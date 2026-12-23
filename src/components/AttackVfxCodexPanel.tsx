import React, { useCallback, useMemo, useState } from 'react';
import { Download, Film, Layers, Pause, Play, RotateCcw, Swords } from 'lucide-react';
import {
  ATTACK_VFX_CONCEPT_SHEET_PATH,
  ATTACK_VFX_FRAME_COUNTS,
  ATTACK_VFX_LIST,
  ATTACK_VFX_SPECS,
  AttackColorMode,
  AttackVfxPhase,
  AttackVfxType,
  CINEMATIC_RIDER_ORDER,
  resolveAttackPalette,
  resolveRiderAttackPalette,
} from '../data/attackVfxSpec';
import { CHARACTERS } from '../data/characters';
import { CODEX_ENEMIES, toCodexEnemyDef } from '../data/codexData';
import { getDisplayRiderName, getRiderFormDef } from '../data/riderForms';
import type { CharacterDefinition, RiderFormMode } from '../types/game';
import { buildExportAttackSheetCanvas } from '../utils/attackVfxRenderer';
import { soundFx } from '../utils/soundFx';
import {
  AttackSpriteSheetPreview,
  AttackTypeIcon,
  AttackVfxPreviewMode,
  PixelAttackVfxStage,
} from './PixelAttackVfx';
import { hasCinematicUltimate, UltimateCutscene } from './UltimateCutscene';

interface AttackVfxCodexPanelProps {
  searchQuery?: string;
}

const SafeAttackSheetImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="w-full py-10 px-4 border border-dashed border-white/20 bg-[#080B14] text-center text-xs text-slate-400">
        ไม่พบภาพ Concept Sheet ต้นฉบับ — ดูแอนิเมชันและสเปกทั้ง 11 แบบได้ในโหมด Live Preview
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-auto block"
    />
  );
};

type StudioView = 'LIVE' | 'SHEET';

const PHASE_OPTIONS: Array<{ id: AttackVfxPreviewMode; label: string }> = [
  { id: 'AUTO', label: 'เล่นครบ 4 ช่วง' },
  { id: 'START', label: `Start (${ATTACK_VFX_FRAME_COUNTS.START}f)` },
  { id: 'ATTACK', label: `Attack (${ATTACK_VFX_FRAME_COUNTS.ATTACK}f)` },
  { id: 'IMPACT', label: `Impact (${ATTACK_VFX_FRAME_COUNTS.IMPACT}f)` },
  { id: 'END', label: `End (${ATTACK_VFX_FRAME_COUNTS.END}f)` },
];

export const AttackVfxCodexPanel: React.FC<AttackVfxCodexPanelProps> = ({ searchQuery = '' }) => {
  const [viewMode, setViewMode] = useState<StudioView>('LIVE');
  const [selectedType, setSelectedType] = useState<AttackVfxType>('NORMAL_ATTACK');
  const [selectedRiderId, setSelectedRiderId] = useState<string>('PR-020');
  const [formMode, setFormMode] = useState<RiderFormMode>('BASE');
  const [colorMode, setColorMode] = useState<AttackColorMode>('RIDER');
  const [phaseMode, setPhaseMode] = useState<AttackVfxPreviewMode>('AUTO');
  const [paused, setPaused] = useState(false);
  const [manualFrame, setManualFrame] = useState<{ phase: AttackVfxPhase; frame: number } | null>(null);
  const [liveCell, setLiveCell] = useState<{ phase: AttackVfxPhase; frame: number }>({
    phase: 'START',
    frame: 0,
  });
  const [replayNonce, setReplayNonce] = useState(0);
  const [includeGuides, setIncludeGuides] = useState(false);
  const [previewCutscene, setPreviewCutscene] = useState(false);

  const cinematicRiders = useMemo(
    () =>
      CINEMATIC_RIDER_ORDER.map((id) => CHARACTERS.find((c) => c.id === id)).filter(
        (c): c is CharacterDefinition => Boolean(c)
      ),
    []
  );

  const activeRider = useMemo(
    () => CHARACTERS.find((c) => c.id === selectedRiderId) || CHARACTERS[0],
    [selectedRiderId]
  );

  const activeRiderForm = useMemo(() => getRiderFormDef(activeRider.id), [activeRider.id]);
  const effectiveForm: RiderFormMode = activeRiderForm ? formMode : 'BASE';
  const hasCutscene = hasCinematicUltimate(activeRider.id);

  const targetEnemy = useMemo(() => {
    const entry = CODEX_ENEMIES.find((e) => e.category === 'MONSTER') || CODEX_ENEMIES[0];
    return toCodexEnemyDef(entry);
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const visibleTypes = useMemo(() => {
    if (!q) return ATTACK_VFX_LIST;
    return ATTACK_VFX_LIST.filter(
      (item) =>
        item.nameEn.toLowerCase().includes(q) ||
        item.nameTh.toLowerCase().includes(q) ||
        item.shapeSummaryTh.toLowerCase().includes(q) ||
        item.usageTh.toLowerCase().includes(q)
    );
  }, [q]);

  const activeSpec = ATTACK_VFX_SPECS[selectedType] || ATTACK_VFX_LIST[0];
  const activePalette = useMemo(
    () => resolveAttackPalette(activeSpec.id, activeRider, effectiveForm, colorMode),
    [activeSpec.id, activeRider, effectiveForm, colorMode]
  );

  const handleSelectRider = useCallback((id: string) => {
    soundFx.tap();
    setSelectedRiderId(id);
    if (!getRiderFormDef(id)) {
      setFormMode('BASE');
    }
    setReplayNonce((n) => n + 1);
  }, []);

  const handleSelectType = useCallback((id: AttackVfxType) => {
    soundFx.tap();
    setSelectedType(id);
    setManualFrame(null);
    setPaused(false);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleSelectPhase = useCallback((mode: AttackVfxPreviewMode) => {
    soundFx.tap();
    setPhaseMode(mode);
    setManualFrame(null);
    setPaused(false);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleFrameChange = useCallback((phase: AttackVfxPhase, frame: number) => {
    setLiveCell((prev) => (prev.phase === phase && prev.frame === frame ? prev : { phase, frame }));
  }, []);

  const handleSelectCell = useCallback((phase: AttackVfxPhase, frame: number) => {
    soundFx.tap();
    setManualFrame({ phase, frame });
    setPaused(true);
    setLiveCell({ phase, frame });
  }, []);

  const handleDownloadSheet = useCallback(
    (scale: 1 | 2) => {
      soundFx.tap();
      const canvas = buildExportAttackSheetCanvas(activeSpec.id, activePalette, scale, includeGuides);
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const riderTag =
        colorMode === 'CONCEPT'
          ? 'concept'
          : `${activeRider.id.toLowerCase()}_${effectiveForm.toLowerCase()}`;
      link.href = url;
      link.download = `attack_vfx_${activeSpec.id.toLowerCase()}_${riderTag}_${scale}x${
        includeGuides ? '_guides' : ''
      }.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    [activeSpec.id, activePalette, includeGuides, colorMode, activeRider.id, effectiveForm]
  );

  const swatchEntries = useMemo(
    () => [
      { label: 'Primary', hex: activePalette.primary },
      { label: 'Secondary', hex: activePalette.secondary },
      { label: 'Accent', hex: activePalette.accent },
      { label: 'Bright', hex: activePalette.bright },
      { label: 'Deep', hex: activePalette.deep },
    ],
    [activePalette]
  );

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Mode Switch + Phase Bar */}
      <section className="bg-[#0B0E1A] border border-[#28314D] p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                setViewMode('LIVE');
              }}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-mono font-bold border inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'LIVE'
                  ? 'bg-[#D9B675] text-[#090B14] border-[#FDE68A]'
                  : 'bg-[#12172B] text-slate-300 border-[#28314D] hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Live 11 Types</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                setViewMode('SHEET');
              }}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-mono font-bold border inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'SHEET'
                  ? 'bg-[#D9B675] text-[#090B14] border-[#FDE68A]'
                  : 'bg-[#12172B] text-slate-300 border-[#28314D] hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Concept Sheet</span>
            </button>
          </div>

          {viewMode === 'LIVE' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {PHASE_OPTIONS.map((opt) => {
                const active = !manualFrame && phaseMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPhase(opt.id)}
                    className={`min-h-[32px] px-2.5 py-1 text-[11px] font-mono border whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400'
                        : 'bg-[#12172B] text-slate-300 border-[#28314D] hover:border-cyan-400/50 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Rider & Palette Controls */}
        {viewMode === 'LIVE' && (
          <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-amber-300 uppercase mr-1">
                Cinematic Ult:
              </span>
              {cinematicRiders.map((r) => {
                const pal = resolveRiderAttackPalette(r, 'BASE');
                const selected = activeRider.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRider(r.id)}
                    className={`min-h-[32px] px-2.5 py-1 text-[11px] font-mono border inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#1A223B] text-white border-[#FDE68A]'
                        : 'bg-[#101424] text-slate-300 border-[#28314D] hover:text-white hover:border-white/30'
                    }`}
                  >
                    <span className="inline-flex w-3 h-3 border border-white/40 shrink-0 overflow-hidden">
                      <span className="w-1/2 h-full" style={{ backgroundColor: pal.primary }} />
                      <span className="w-1/2 h-full" style={{ backgroundColor: pal.secondary }} />
                    </span>
                    <span>{r.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-300">
                <span>Rider:</span>
                <select
                  value={activeRider.id}
                  onChange={(e) => handleSelectRider(e.target.value)}
                  className="min-h-[32px] px-2 py-1 bg-[#12172B] border border-[#28314D] text-xs font-mono text-[#F1EDE4] focus:outline-none focus:border-cyan-400"
                >
                  {CHARACTERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {hasCinematicUltimate(c.id) ? '★ ' : ''}
                      {c.name} ({c.rarity})
                    </option>
                  ))}
                </select>
              </label>

              {activeRiderForm && (
                <div className="inline-flex border border-[#28314D] overflow-hidden">
                  {(['BASE', 'FINAL'] as const).map((fm) => (
                    <button
                      key={fm}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setFormMode(fm);
                        setReplayNonce((n) => n + 1);
                      }}
                      className={`min-h-[32px] px-2.5 py-1 text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        effectiveForm === fm
                          ? 'bg-amber-400 text-[#090B14]'
                          : 'bg-[#12172B] text-slate-300 hover:text-white'
                      }`}
                    >
                      {fm}
                    </button>
                  ))}
                </div>
              )}

              <div className="inline-flex border border-[#28314D] overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setColorMode('RIDER');
                  }}
                  className={`min-h-[32px] px-2.5 py-1 text-[11px] font-mono whitespace-nowrap cursor-pointer transition-colors ${
                    colorMode === 'RIDER'
                      ? 'bg-cyan-500/25 text-cyan-200'
                      : 'bg-[#12172B] text-slate-300 hover:text-white'
                  }`}
                >
                  สีตัวละคร
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setColorMode('CONCEPT');
                  }}
                  className={`min-h-[32px] px-2.5 py-1 text-[11px] font-mono whitespace-nowrap cursor-pointer transition-colors border-l border-[#28314D] ${
                    colorMode === 'CONCEPT'
                      ? 'bg-cyan-500/25 text-cyan-200'
                      : 'bg-[#12172B] text-slate-300 hover:text-white'
                  }`}
                >
                  สีต้นแบบ
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {viewMode === 'SHEET' ? (
        <section className="bg-[#0B0E1A] border border-[#28314D] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#F1EDE4]">
                Attack VFX Reference Concept Sheet (11 ประเภท)
              </h3>
              <p className="text-xs text-slate-400">
                ภาพแนวทางต้นแบบสำหรับพัฒนาเป็น Sprite Sheet 4 ช่วง (Start / Attack / Impact / End)
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              128×64 / frame · 14 frames / type
            </span>
          </div>
          <div className="border border-white/15 bg-[#070912] p-2">
            <SafeAttackSheetImage
              src={ATTACK_VFX_CONCEPT_SHEET_PATH}
              alt="Pixel Rider Heroes 11 Attack VFX Concept Sheet"
            />
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left 7 cols: 11 Animated Attack Type Cards */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visibleTypes.map((spec) => {
              const cardPalette = resolveAttackPalette(spec.id, activeRider, effectiveForm, colorMode);
              const isSelected = spec.id === activeSpec.id;
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => handleSelectType(spec.id)}
                  className={`text-left bg-[#0B0E1A] border p-2.5 space-y-2 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#FDE68A] bg-[#13182B]'
                      : 'border-[#28314D] hover:border-cyan-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <AttackTypeIcon type={spec.id} palette={cardPalette} size={18} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F1EDE4] truncate">
                          {String(spec.order).padStart(2, '0')}. {spec.nameEn}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{spec.nameTh}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                      <span
                        className="w-2.5 h-2.5 border border-white/30"
                        style={{ backgroundColor: cardPalette.primary }}
                      />
                      <span
                        className="w-2.5 h-2.5 border border-white/30"
                        style={{ backgroundColor: cardPalette.secondary }}
                      />
                      <span
                        className="w-2.5 h-2.5 border border-white/30"
                        style={{ backgroundColor: cardPalette.accent }}
                      />
                    </div>
                  </div>

                  <PixelAttackVfxStage
                    type={spec.id}
                    palette={cardPalette}
                    rider={activeRider}
                    formMode={effectiveForm}
                    targetEnemy={targetEnemy}
                    phaseMode={phaseMode}
                    paused={paused && isSelected}
                    replayNonce={replayNonce}
                    spriteSize={44}
                  />

                  <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                    {spec.shapeSummaryTh}
                  </p>
                </button>
              );
            })}
            {visibleTypes.length === 0 && (
              <div className="sm:col-span-2 bg-[#0B0E1A] border border-[#28314D] p-8 text-center text-xs text-slate-400">
                ไม่พบเอฟเฟกต์โจมตีที่ตรงกับคำค้นหา
              </div>
            )}
          </div>

          {/* Right 5 cols: Sticky Inspector & Sprite Sheet Exporter */}
          <aside className="xl:col-span-5 xl:sticky xl:top-3 bg-[#0B0E1A] border border-[#28314D] p-3.5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <AttackTypeIcon type={activeSpec.id} palette={activePalette} size={22} />
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-cyan-300 uppercase tabular-nums">
                    TYPE {String(activeSpec.order).padStart(2, '0')} / 11 · {activeSpec.fps} FPS
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#F1EDE4] truncate">
                    {activeSpec.nameEn}
                  </h3>
                  <div className="text-xs text-slate-400">{activeSpec.nameTh}</div>
                </div>
              </div>
              {hasCutscene && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setPreviewCutscene(true);
                  }}
                  className="min-h-[32px] px-2.5 py-1 text-[11px] font-mono font-bold bg-amber-400/15 text-amber-200 border border-amber-400/60 hover:bg-amber-400/25 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>ดูฉากไม้ตาย</span>
                </button>
              )}
            </div>

            {/* Active Rider & Form Summary */}
            <div className="bg-[#111629] border border-white/10 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-200 truncate">
                <span className="text-slate-400 mr-1.5">ตัวละคร:</span>
                <strong>{getDisplayRiderName(activeRider, effectiveForm)}</strong>
              </div>
              <span className="text-[10px] font-mono text-cyan-300">
                {colorMode === 'RIDER'
                  ? hasCutscene
                    ? 'Cutscene-Matched Palette'
                    : 'Signature Rider Palette'
                  : 'Concept Default Palette'}
              </span>
            </div>

            {/* Large Interactive Preview Stage */}
            <PixelAttackVfxStage
              type={activeSpec.id}
              palette={activePalette}
              rider={activeRider}
              formMode={effectiveForm}
              targetEnemy={targetEnemy}
              phaseMode={phaseMode}
              paused={paused}
              manualFrame={manualFrame}
              replayNonce={replayNonce}
              spriteSize={62}
              onFrameChange={handleFrameChange}
            />

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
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
                  className="min-h-[34px] px-3 py-1 text-xs font-mono bg-[#12172B] border border-[#28314D] text-slate-200 hover:border-cyan-400 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>{paused ? 'Play' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setManualFrame(null);
                    setPaused(false);
                    setPhaseMode('AUTO');
                    setReplayNonce((n) => n + 1);
                  }}
                  className="min-h-[34px] px-3 py-1 text-xs font-mono bg-[#12172B] border border-[#28314D] text-slate-200 hover:border-cyan-400 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay 4-Phase</span>
                </button>
              </div>

              <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                {liveCell.phase} · F{liveCell.frame + 1}/{ATTACK_VFX_FRAME_COUNTS[liveCell.phase]}
              </span>
            </div>

            {/* 4-Phase Thai Breakdown */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[#101526] border border-white/10 p-2">
                <div className="font-mono font-bold text-amber-300">1. Start</div>
                <div className="text-slate-300 leading-snug mt-0.5">{activeSpec.startDescTh}</div>
              </div>
              <div className="bg-[#101526] border border-white/10 p-2">
                <div className="font-mono font-bold text-cyan-300">2. Attack</div>
                <div className="text-slate-300 leading-snug mt-0.5">{activeSpec.attackDescTh}</div>
              </div>
              <div className="bg-[#101526] border border-white/10 p-2">
                <div className="font-mono font-bold text-rose-300">3. Impact</div>
                <div className="text-slate-300 leading-snug mt-0.5">{activeSpec.impactDescTh}</div>
              </div>
              <div className="bg-[#101526] border border-white/10 p-2">
                <div className="font-mono font-bold text-violet-300">4. End</div>
                <div className="text-slate-300 leading-snug mt-0.5">{activeSpec.endDescTh}</div>
              </div>
            </div>

            {/* Usage & Palette Hex Swatches */}
            <div className="text-[11px] text-slate-300 bg-[#101526] border border-white/10 px-2.5 py-1.5">
              <span className="text-slate-400 mr-1.5">การใช้งานในเกม:</span>
              <span>{activeSpec.usageTh}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-300">
              {swatchEntries.map((sw) => (
                <div
                  key={sw.label}
                  className="inline-flex items-center gap-1.5 bg-[#101526] border border-white/10 px-2 py-1"
                >
                  <span
                    className="w-3 h-3 border border-white/30 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span className="text-slate-400">{sw.label}</span>
                  <span className="text-slate-200 tabular-nums">{sw.hex}</span>
                </div>
              ))}
            </div>

            {/* Clickable 4x4 Sprite Sheet Strip */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-slate-200">Sprite Sheet (4×4)</span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeGuides}
                    onChange={(e) => setIncludeGuides(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>ใส่เส้นตาราง</span>
                </label>
              </div>
              <AttackSpriteSheetPreview
                type={activeSpec.id}
                palette={activePalette}
                activeCell={manualFrame || liveCell}
                onSelectCell={handleSelectCell}
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSheet(1)}
                  className="min-h-[34px] px-2.5 py-1.5 text-xs font-mono bg-[#12172B] border border-[#28314D] text-slate-200 hover:border-cyan-400 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG 1× (128×64)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSheet(2)}
                  className="min-h-[34px] px-2.5 py-1.5 text-xs font-mono bg-[#D9B675] border border-[#FDE68A] text-[#090B14] font-bold hover:brightness-105 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG 2× (256×128)</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {previewCutscene && (
        <UltimateCutscene
          character={activeRider}
          formMode={effectiveForm}
          skillName={
            effectiveForm === 'FINAL' && activeRiderForm
              ? activeRiderForm.enhancedUltimateName
              : activeRider.ultimateSkill.name
          }
          showExplosionInCutscene
          onComplete={() => setPreviewCutscene(false)}
        />
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import {
  GHOST_ASSET_MANIFEST_URL,
  GHOST_AUDIO_CONFIG,
  GHOST_COMBAT_POSE_ASSETS,
  GHOST_COMBAT_POSE_LIST,
  GHOST_COMBAT_POSE_PAIRED_VFX,
  GHOST_FINISHER_POSE_ASSETS,
  GHOST_FINISHER_POSE_LIST,
  GHOST_OMEGA_DRIVE_SEQUENCE,
  GHOST_VFX_ASSETS,
  GHOST_VFX_LIST,
  GhostCombatPoseKey,
  GhostPoseAsset,
  GhostVfxAsset,
  GhostVfxLayerRef,
} from '../data/ghostSpriteAssets';

const PREVIEW_SCALE = 2;

const CHECKER_BG: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.06) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
};

const GhostPivotPreview: React.FC<{
  pose: GhostPoseAsset;
  vfxLayers: GhostVfxLayerRef[];
  showBody: boolean;
  scale?: number;
}> = ({ pose, vfxLayers, showBody, scale = PREVIEW_SCALE }) => {
  const behind = vfxLayers.filter((v) => v.z === 'behind');
  const front = vfxLayers.filter((v) => v.z === 'front');
  const anchorTop = pose.airborne ? '50%' : '86%';

  const renderVfx = (layer: GhostVfxLayerRef, idx: number) => {
    const asset = GHOST_VFX_ASSETS[layer.key];
    if (!asset) return null;
    return (
      <img
        key={`${layer.key}-${idx}`}
        src={asset.file}
        alt={asset.label}
        draggable={false}
        className="absolute max-w-none pointer-events-none"
        style={{
          left: (asset.anchorDx + (layer.dx ?? 0)) * scale,
          top: (asset.anchorDy + (layer.dy ?? 0)) * scale,
          width: asset.width * scale,
          height: asset.height * scale,
          opacity: layer.opacity ?? 1,
          imageRendering: 'pixelated',
        }}
      />
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden" style={CHECKER_BG}>
      <div className="absolute left-1/2" style={{ top: anchorTop, width: 0, height: 0 }}>
        <div className="absolute left-0 top-0 z-10">{behind.map(renderVfx)}</div>
        {showBody && (
          <img
            src={pose.file}
            alt={pose.label}
            draggable={false}
            className="absolute max-w-none z-20 pointer-events-none"
            style={{
              left: -pose.pivotX * scale,
              top: -pose.pivotY * scale,
              width: pose.width * scale,
              height: pose.height * scale,
              imageRendering: 'pixelated',
            }}
          />
        )}
        <div className="absolute left-0 top-0 z-30">{front.map(renderVfx)}</div>
      </div>
    </div>
  );
};

export const GhostSpriteLabPanel: React.FC = () => {
  const [section, setSection] = useState<'FINISHER' | 'POSES' | 'VFX' | 'EXPORTS'>('FINISHER');
  const [stageIdx, setStageIdx] = useState(4); // default to Phase 04 Omega Drive kick dive
  const [playing, setPlaying] = useState(false);
  const [selectedPoseKey, setSelectedPoseKey] = useState<GhostCombatPoseKey>('ghost_idle');
  const [showPoseVfx, setShowPoseVfx] = useState(true);

  const [showBody, setShowBody] = useState(true);
  const [showDriverAuraFx, setShowDriverAuraFx] = useState(true);
  const [showEyeAfterimageFx, setShowEyeAfterimageFx] = useState(true);
  const [showTrailImpactFx, setShowTrailImpactFx] = useState(true);

  useEffect(() => {
    if (!playing || section !== 'FINISHER') return;
    const step = GHOST_OMEGA_DRIVE_SEQUENCE[stageIdx] ?? GHOST_OMEGA_DRIVE_SEQUENCE[0];
    const timer = window.setTimeout(() => {
      setStageIdx((prev) => (prev + 1) % GHOST_OMEGA_DRIVE_SEQUENCE.length);
    }, step.durationMs);
    return () => window.clearTimeout(timer);
  }, [playing, section, stageIdx]);

  const currentStage = GHOST_OMEGA_DRIVE_SEQUENCE[stageIdx] ?? GHOST_OMEGA_DRIVE_SEQUENCE[0];
  const currentFinisherPose = GHOST_FINISHER_POSE_ASSETS[currentStage.pose];

  const activeFinisherVfx = currentStage.vfx.filter((layer) => {
    const cat = GHOST_VFX_ASSETS[layer.key]?.category;
    if (cat === 'DRIVER_AURA') return showDriverAuraFx;
    if (cat === 'EYE_AFTERIMAGE') return showEyeAfterimageFx;
    if (cat === 'TRAIL_IMPACT') return showTrailImpactFx;
    return true;
  });

  const selectedCombatPose = GHOST_COMBAT_POSE_ASSETS[selectedPoseKey];
  const selectedCombatVfx = showPoseVfx ? GHOST_COMBAT_POSE_PAIRED_VFX[selectedPoseKey] : [];

  const triggerDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="mt-3 border border-orange-500/40 bg-[#0E0B09]/95 p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-500/25 pb-2">
        <div>
          <div
            className="text-[11px] font-bold tracking-wider text-orange-300"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            GHOST SPRITE LAB // ORE DAMASHII (64px NATIVE)
          </div>
          <div className="text-[11px] text-slate-400">
            8 Combat Poses · 8 Omega Drive Poses · 17 Separated VFX PNGs · Nearest-Neighbor
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {(['FINISHER', 'POSES', 'VFX', 'EXPORTS'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSection(tab)}
              className={`px-2.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                section === tab
                  ? 'bg-orange-600/80 border-orange-300 text-white'
                  : 'bg-[#17120E] border-orange-500/30 text-orange-200/80 hover:border-orange-400/60'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {section === 'FINISHER' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-2.5">
            <div className="relative h-56 border border-orange-500/30">
              <GhostPivotPreview
                pose={currentFinisherPose}
                vfxLayers={activeFinisherVfx}
                showBody={showBody}
              />
              <div className="absolute top-1.5 left-1.5 bg-black/80 px-2 py-0.5 text-[10px] font-mono font-bold text-orange-300 border border-orange-500/40">
                P{currentStage.phaseNumber} · {currentStage.title}
              </div>
              <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="px-2 py-1 bg-black/80 hover:bg-orange-600/80 border border-orange-400/60 text-orange-100 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{playing ? 'STOP' : 'PLAY'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="font-mono font-bold text-[10px] text-orange-300">LAYER TOGGLES</div>
              {[
                { label: 'Body Sprite', val: showBody, set: setShowBody },
                { label: 'Driver / Aura FX', val: showDriverAuraFx, set: setShowDriverAuraFx },
                { label: 'Eye / Afterimage FX', val: showEyeAfterimageFx, set: setShowEyeAfterimageFx },
                { label: 'Trail / Impact FX', val: showTrailImpactFx, set: setShowTrailImpactFx },
              ].map((t) => (
                <label
                  key={t.label}
                  className="flex items-center justify-between px-2 py-1 bg-[#161210] border border-orange-500/20 cursor-pointer"
                >
                  <span className="text-slate-200">{t.label}</span>
                  <input
                    type="checkbox"
                    checked={t.val}
                    onChange={(e) => t.set(e.target.checked)}
                    className="accent-orange-500"
                  />
                </label>
              ))}
              {!GHOST_AUDIO_CONFIG.hasDedicatedAudio && (
                <div className="text-[10px] text-amber-300/85 bg-amber-950/35 border border-amber-500/30 p-1.5 leading-snug">
                  Audio note: Ghost-specific MP3s not installed — using synth SFX fallback.
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {GHOST_OMEGA_DRIVE_SEQUENCE.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStageIdx(idx);
                }}
                className={`px-2 py-1 text-[10px] border cursor-pointer ${
                  stageIdx === idx
                    ? 'bg-orange-600/80 border-orange-300 text-white'
                    : 'bg-[#17120E] border-orange-500/25 text-slate-300 hover:border-orange-400/60'
                }`}
              >
                {st.phaseNumber} {st.title.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'POSES' && (
        <div className="space-y-2.5">
          <div className="relative h-52 border border-orange-500/30">
            <GhostPivotPreview
              pose={selectedCombatPose}
              vfxLayers={selectedCombatVfx}
              showBody
            />
            <div className="absolute top-1.5 left-1.5 bg-black/80 px-2 py-0.5 text-[10px] font-mono font-bold text-orange-300 border border-orange-500/40">
              {selectedCombatPose.label} ({selectedCombatPose.width}×{selectedCombatPose.height})
            </div>
            <label className="absolute bottom-1.5 right-1.5 flex items-center gap-1.5 px-2 py-1 bg-black/80 border border-orange-500/40 text-[10px] text-orange-100 cursor-pointer">
              <input
                type="checkbox"
                checked={showPoseVfx}
                onChange={(e) => setShowPoseVfx(e.target.checked)}
                className="accent-orange-500"
              />
              <span>Paired VFX</span>
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {GHOST_COMBAT_POSE_LIST.map((pose) => (
              <button
                key={pose.key}
                type="button"
                onClick={() => setSelectedPoseKey(pose.key as GhostCombatPoseKey)}
                className={`p-1.5 text-left border cursor-pointer ${
                  selectedPoseKey === pose.key
                    ? 'bg-orange-950/60 border-orange-300'
                    : 'bg-[#17120E] border-orange-500/20 hover:border-orange-400/60'
                }`}
              >
                <div className="h-14 flex items-center justify-center" style={CHECKER_BG}>
                  <img
                    src={pose.file}
                    alt={pose.label}
                    className="max-h-12 object-contain pixelated"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <div className="mt-1 text-[10px] text-orange-200 truncate">{pose.thLabel}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'VFX' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-72 overflow-y-auto pr-1">
          {GHOST_VFX_LIST.map((vfx: GhostVfxAsset) => (
            <div
              key={vfx.key}
              className="p-1.5 border border-orange-500/25 bg-[#17120E] flex flex-col justify-between gap-1"
            >
              <div className="h-16 flex items-center justify-center overflow-hidden" style={CHECKER_BG}>
                <img
                  src={vfx.file}
                  alt={vfx.label}
                  className="max-h-14 max-w-full object-contain pixelated"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
              <div className="text-[10px] text-orange-200 truncate" title={vfx.label}>
                {vfx.label}
              </div>
              <div className="flex items-center justify-between text-[9px] text-slate-400">
                <span>
                  {vfx.width}×{vfx.height}
                </span>
                <button
                  type="button"
                  onClick={() => triggerDownload(vfx.file, `${vfx.key}.png`)}
                  className="text-orange-300 hover:text-orange-200 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <Download className="w-2.5 h-2.5" />
                  <span>PNG</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'EXPORTS' && (
        <div className="space-y-2 text-[11px]">
          <button
            type="button"
            onClick={() => triggerDownload(GHOST_ASSET_MANIFEST_URL, 'ghost_manifest.json')}
            className="w-full py-1.5 px-3 bg-orange-600/80 hover:bg-orange-500 border border-orange-300 text-white font-mono font-bold text-[10px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>DOWNLOAD manifest.json</span>
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-56 overflow-y-auto pr-1">
            {[...GHOST_COMBAT_POSE_LIST, ...GHOST_FINISHER_POSE_LIST].map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => triggerDownload(p.file, `${p.key}.png`)}
                className="flex items-center justify-between px-2 py-1 bg-[#17120E] hover:bg-orange-950/50 border border-orange-500/20 text-left text-[10px] text-slate-200 cursor-pointer"
              >
                <span className="truncate">{p.key}.png</span>
                <span className="text-orange-300 shrink-0 ml-2">
                  {p.width}×{p.height}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

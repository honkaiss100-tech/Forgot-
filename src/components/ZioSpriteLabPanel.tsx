import React, { useEffect, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import {
  ZIO_ALL_POSE_ASSETS,
  ZIO_ASSET_MANIFEST_URL,
  ZIO_BASE_POSE_ASSETS,
  ZIO_BASE_POSE_LIST,
  ZIO_BASE_POSE_PAIRED_VFX,
  ZIO_FINISHER_POSE_LIST,
  ZIO_TIME_BREAK_SEQUENCE,
  ZIO_VFX_ASSETS,
  ZIO_VFX_LIST,
  ZioBasePoseKey,
  ZioPoseAsset,
  ZioVfxAsset,
  ZioVfxLayerRef,
} from '../data/zioSpriteAssets';
import { soundFx } from '../utils/soundFx';

const PREVIEW_SCALE = 1; // crisp nearest-neighbor preview for 128px master sprites

const CHECKER_BG: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.06) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
};

const PivotSpritePreview: React.FC<{
  pose: ZioPoseAsset;
  vfxLayers: ZioVfxLayerRef[];
  showBody: boolean;
  scale?: number;
}> = ({ pose, vfxLayers, showBody, scale = PREVIEW_SCALE }) => {
  const behind = vfxLayers.filter((v) => v.z === 'behind');
  const front = vfxLayers.filter((v) => v.z === 'front');

  const anchorTop = pose.airborne ? '50%' : '86%';

  const renderVfx = (layer: ZioVfxLayerRef, idx: number) => {
    const asset = ZIO_VFX_ASSETS[layer.key];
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
    <div
      className="relative w-full h-full overflow-hidden"
      style={CHECKER_BG}
    >
      <div
        className="absolute left-1/2"
        style={{ top: anchorTop, width: 0, height: 0 }}
      >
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

export const ZioSpriteLabPanel: React.FC = () => {
  const [section, setSection] = useState<'FINISHER' | 'POSES' | 'VFX' | 'EXPORTS'>('FINISHER');
  const [stageIdx, setStageIdx] = useState(5); // default preview on Time Break execution kick
  const [playing, setPlaying] = useState(false);
  const [selectedPoseKey, setSelectedPoseKey] = useState<ZioBasePoseKey>('zio_idle');
  const [showPoseVfx, setShowPoseVfx] = useState(true);

  const [showBody, setShowBody] = useState(true);
  const [showDriverAuraFx, setShowDriverAuraFx] = useState(true);
  const [showClockKatakanaFx, setShowClockKatakanaFx] = useState(true);
  const [showImpactDustFx, setShowImpactDustFx] = useState(true);

  useEffect(() => {
    if (!playing || section !== 'FINISHER') return;
    const step = ZIO_TIME_BREAK_SEQUENCE[stageIdx] ?? ZIO_TIME_BREAK_SEQUENCE[0];
    const timer = window.setTimeout(() => {
      setStageIdx((prev) => (prev + 1) % ZIO_TIME_BREAK_SEQUENCE.length);
    }, step.durationMs);
    return () => window.clearTimeout(timer);
  }, [playing, section, stageIdx]);

  const currentStage = ZIO_TIME_BREAK_SEQUENCE[stageIdx] ?? ZIO_TIME_BREAK_SEQUENCE[0];
  const currentFinisherPose = ZIO_ALL_POSE_ASSETS[currentStage.pose];

  const activeFinisherVfx = currentStage.vfx.filter((layer) => {
    const cat = ZIO_VFX_ASSETS[layer.key]?.category;
    if (cat === 'DRIVER_AURA') return showDriverAuraFx;
    if (cat === 'CLOCK_KATAKANA') return showClockKatakanaFx;
    if (cat === 'IMPACT_DUST') return showImpactDustFx;
    return true;
  });

  const selectedPose = ZIO_BASE_POSE_ASSETS[selectedPoseKey];
  const selectedPoseVfx: ZioVfxLayerRef[] = showPoseVfx
    ? ZIO_BASE_POSE_PAIRED_VFX[selectedPoseKey].map((key) => ({
        key,
        z: key === 'vfx_clock_circle_large' ? 'behind' : 'front',
      }))
    : [];

  const downloadFileName = (filePath: string) => filePath.split('/').pop() ?? filePath;

  const renderAssetCard = (asset: ZioPoseAsset | ZioVfxAsset) => (
    <div
      key={asset.key}
      className="bg-[#090612] border border-pink-500/25 p-2 flex flex-col gap-1.5"
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
        <span className="text-pink-300 font-bold truncate" title={asset.label}>
          {asset.label}
        </span>
        <a
          href={asset.file}
          download={downloadFileName(asset.file)}
          className="inline-flex items-center gap-1 text-slate-200 hover:text-white shrink-0"
        >
          <Download className="w-3 h-3" />
          <span>PNG</span>
        </a>
      </div>
      <div
        className="border border-white/10 p-2 flex items-center justify-center min-h-[76px]"
        style={CHECKER_BG}
      >
        <img
          src={asset.file}
          alt={asset.label}
          className="max-w-none"
          style={{
            width: Math.min(112, asset.width),
            height: 'auto',
            imageRendering: 'pixelated',
          }}
        />
      </div>
      <div className="text-[9px] font-mono text-slate-400 flex items-center justify-between">
        <span>{asset.width}×{asset.height}px</span>
        {'pivotX' in asset ? (
          <span>pivot ({asset.pivotX},{asset.pivotY})</span>
        ) : (
          <span>dx {asset.anchorDx}, dy {asset.anchorDy}</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="pt-2 border-t border-pink-500/35 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-mono font-bold text-pink-300 tracking-wide">
          ZI-O BASE FORM · CRISP PNG SPRITES (128PX MASTER)
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {(['FINISHER', 'POSES', 'VFX', 'EXPORTS'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                soundFx.tap();
                setSection(tab);
              }}
              className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                section === tab
                  ? 'bg-pink-500 text-[#0B0C14] border-white'
                  : 'bg-[#0B0E1A] text-slate-300 border-[#28314D] hover:border-pink-400/60'
              }`}
            >
              {tab === 'FINISHER'
                ? '8-Stage Finisher'
                : tab === 'POSES'
                  ? '8 Base Poses'
                  : tab === 'VFX'
                    ? '23 VFX Assets'
                    : 'All PNGs'}
            </button>
          ))}
        </div>
      </div>

      {section === 'FINISHER' && (
        <div className="bg-[#090612] border border-pink-500/30 p-2.5 space-y-2">
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="relative shrink-0 w-[220px] h-[196px] bg-[#120D1F] border border-slate-400/30 overflow-hidden">
              <PivotSpritePreview
                pose={currentFinisherPose}
                vfxLayers={activeFinisherVfx}
                showBody={showBody}
                scale={PREVIEW_SCALE}
              />
              <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-pink-300 z-40 bg-black/70 px-1">
                {currentStage.stageCode}/08 · {currentFinisherPose.width}×{currentFinisherPose.height}
              </span>
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-pink-300 font-bold">{currentStage.title}</span>
                <span className="text-slate-300">{currentStage.subtitle}</span>
              </div>
              <input
                type="range"
                min={0}
                max={ZIO_TIME_BREAK_SEQUENCE.length - 1}
                value={stageIdx}
                onChange={(e) => {
                  setPlaying(false);
                  setStageIdx(Number(e.target.value));
                }}
                className="w-full accent-pink-500 cursor-pointer"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    soundFx.tap();
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-pink-500 hover:bg-pink-400 text-[#0B0C14] text-[10px] font-mono font-bold cursor-pointer"
                >
                  {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  onClick={() => setShowBody((v) => !v)}
                  className={`px-1.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showBody ? 'bg-slate-200/15 border-slate-300 text-white' : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  Body
                </button>
                <button
                  onClick={() => setShowDriverAuraFx((v) => !v)}
                  className={`px-1.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showDriverAuraFx ? 'bg-pink-500/20 border-pink-400 text-pink-200' : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  Driver/Aura FX
                </button>
                <button
                  onClick={() => setShowClockKatakanaFx((v) => !v)}
                  className={`px-1.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showClockKatakanaFx ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-200' : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  Clock/Katakana FX
                </button>
                <button
                  onClick={() => setShowImpactDustFx((v) => !v)}
                  className={`px-1.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showImpactDustFx ? 'bg-slate-300/20 border-slate-300 text-slate-100' : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  Impact/Dust FX
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[9px] font-mono text-slate-400">
                <span>Nearest-neighbor · pivot ({currentFinisherPose.pivotX},{currentFinisherPose.pivotY})</span>
                <a
                  href={currentFinisherPose.file}
                  download={downloadFileName(currentFinisherPose.file)}
                  className="inline-flex items-center gap-1 text-pink-300 hover:text-white"
                >
                  <Download className="w-3 h-3" />
                  <span>Body PNG</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'POSES' && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-center bg-[#090612] border border-pink-500/30 p-2.5">
          <div className="relative shrink-0 w-[210px] h-[184px] bg-[#120D1F] border border-pink-500/35 overflow-hidden">
            <PivotSpritePreview
              pose={selectedPose}
              vfxLayers={selectedPoseVfx}
              showBody
              scale={PREVIEW_SCALE}
            />
            <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-pink-300 z-40 bg-black/70 px-1">
              {selectedPose.width}×{selectedPose.height}px
            </span>
          </div>
          <div className="flex-1 w-full space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full">
              {ZIO_BASE_POSE_LIST.map((p) => (
                <button
                  key={p.key}
                  onClick={() => {
                    soundFx.tap();
                    setSelectedPoseKey(p.key as ZioBasePoseKey);
                  }}
                  className={`px-2 py-1.5 text-[10px] font-mono font-bold border cursor-pointer truncate ${
                    selectedPoseKey === p.key
                      ? 'bg-pink-500/25 border-white text-white'
                      : 'bg-[#101624] border-[#28314D] text-slate-300 hover:border-pink-400/60'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
              <button
                onClick={() => setShowPoseVfx((v) => !v)}
                className={`px-2 py-1 border cursor-pointer ${
                  showPoseVfx ? 'bg-pink-500/20 border-pink-400 text-pink-200' : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                }`}
              >
                {showPoseVfx ? 'VFX Layer: ON' : 'VFX Layer: OFF'}
              </button>
              <a
                href={selectedPose.file}
                download={downloadFileName(selectedPose.file)}
                className="inline-flex items-center gap-1 text-pink-300 hover:text-white"
              >
                <Download className="w-3 h-3" />
                <span>Download {downloadFileName(selectedPose.file)}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {section === 'VFX' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-[340px] overflow-y-auto pr-1">
          {ZIO_VFX_LIST.map(renderAssetCard)}
        </div>
      )}

      {section === 'EXPORTS' && (
        <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#090612] border border-pink-500/35 px-2.5 py-2 text-[10px] font-mono">
            <span className="text-slate-200">
              16 Transparent Character Poses · Nearest-Neighbor (128px Master, Ex-Aid Scale)
            </span>
            <a
              href={ZIO_ASSET_MANIFEST_URL}
              download="manifest.json"
              className="inline-flex items-center gap-1 px-2 py-1 bg-pink-500 hover:bg-pink-400 text-[#0B0C14] font-bold"
            >
              <Download className="w-3 h-3" />
              <span>manifest.json</span>
            </a>
          </div>
          <div className="text-[10px] font-mono font-bold text-pink-300">BASE POSES (8)</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ZIO_BASE_POSE_LIST.map(renderAssetCard)}
          </div>
          <div className="text-[10px] font-mono font-bold text-pink-300">TIME BREAK FINISHER POSES (8)</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ZIO_FINISHER_POSE_LIST.map(renderAssetCard)}
          </div>
        </div>
      )}
    </div>
  );
};

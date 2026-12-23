import React, { useEffect, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import {
  DRIVE_ASSET_MANIFEST_URL,
  DRIVE_POSE_ASSETS,
  DRIVE_POSE_LIST,
  DRIVE_POSE_PAIRED_VFX,
  DRIVE_VFX_ASSETS,
  DRIVE_VFX_LIST,
  DrivePoseAsset,
  DrivePoseKey,
  DriveVfxAsset,
  DriveVfxLayerRef,
} from '../data/driveSpriteAssets';

const PREVIEW_SCALE = 2;

const CHECKER_BG: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.06) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
};

const DrivePivotPreview: React.FC<{
  pose: DrivePoseAsset;
  vfxLayers: DriveVfxLayerRef[];
  scale?: number;
}> = ({ pose, vfxLayers, scale = PREVIEW_SCALE }) => {
  const behind = vfxLayers.filter((v) => v.z === 'behind');
  const front = vfxLayers.filter((v) => v.z === 'front');
  const anchorTop = pose.airborne ? '52%' : '86%';

  const renderVfx = (layer: DriveVfxLayerRef, idx: number) => {
    const asset = DRIVE_VFX_ASSETS[layer.key];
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
        <div className="absolute left-0 top-0 z-30">{front.map(renderVfx)}</div>
      </div>
    </div>
  );
};

export const DriveSpriteLabPanel: React.FC = () => {
  const [section, setSection] = useState<'POSES' | 'VFX' | 'EXPORTS'>('POSES');
  const [selectedPoseKey, setSelectedPoseKey] = useState<DrivePoseKey>('drive_idle');
  const [showPoseVfx, setShowPoseVfx] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || section !== 'POSES') return;
    const keys = DRIVE_POSE_LIST.map((p) => p.key as DrivePoseKey);
    const timer = window.setTimeout(() => {
      setSelectedPoseKey((prev) => {
        const idx = keys.indexOf(prev);
        return keys[(idx + 1) % keys.length];
      });
    }, 680);
    return () => window.clearTimeout(timer);
  }, [playing, section, selectedPoseKey]);

  const selectedPose = DRIVE_POSE_ASSETS[selectedPoseKey];
  const pairedVfx = showPoseVfx ? DRIVE_POSE_PAIRED_VFX[selectedPoseKey] : [];

  const triggerDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="mt-3 border border-red-500/45 bg-[#110809]/95 p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-500/25 pb-2">
        <div>
          <div
            className="text-[11px] font-bold tracking-wider text-red-300"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            DRIVE SPRITE LAB // TYPE SPEED (64px NATIVE)
          </div>
          <div className="text-[11px] text-slate-400">
            8 Combat Poses · 12 Separated VFX PNGs · Nearest-Neighbor
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {(['POSES', 'VFX', 'EXPORTS'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSection(tab)}
              className={`px-2.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                section === tab
                  ? 'bg-red-600/85 border-red-300 text-white'
                  : 'bg-[#1A0D0E] border-red-500/30 text-red-200/80 hover:border-red-400/70'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {section === 'POSES' && (
        <div className="space-y-2.5">
          <div className="relative h-52 border border-red-500/35">
            <DrivePivotPreview pose={selectedPose} vfxLayers={pairedVfx} />
            <div className="absolute top-1.5 left-1.5 bg-black/80 px-2 py-0.5 text-[10px] font-mono font-bold text-red-300 border border-red-500/40">
              {selectedPose.label} ({selectedPose.width}×{selectedPose.height})
            </div>
            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="px-2 py-1 bg-black/80 hover:bg-red-600/80 border border-red-400/60 text-red-100 text-[10px] inline-flex items-center gap-1 cursor-pointer"
              >
                {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{playing ? 'STOP' : 'CYCLE'}</span>
              </button>
              <label className="flex items-center gap-1.5 px-2 py-1 bg-black/80 border border-red-500/40 text-[10px] text-red-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPoseVfx}
                  onChange={(e) => setShowPoseVfx(e.target.checked)}
                  className="accent-red-500"
                />
                <span>Paired VFX</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {DRIVE_POSE_LIST.map((pose) => (
              <button
                key={pose.key}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setSelectedPoseKey(pose.key as DrivePoseKey);
                }}
                className={`p-1.5 text-left border cursor-pointer ${
                  selectedPoseKey === pose.key
                    ? 'bg-red-950/65 border-red-300'
                    : 'bg-[#1A0D0E] border-red-500/20 hover:border-red-400/60'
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
                <div className="mt-1 text-[10px] text-red-200 truncate">{pose.thLabel}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'VFX' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-72 overflow-y-auto pr-1">
          {DRIVE_VFX_LIST.map((vfx: DriveVfxAsset) => (
            <div
              key={vfx.key}
              className="p-1.5 border border-red-500/25 bg-[#1A0D0E] flex flex-col justify-between gap-1"
            >
              <div className="h-16 flex items-center justify-center overflow-hidden" style={CHECKER_BG}>
                <img
                  src={vfx.file}
                  alt={vfx.label}
                  className="max-h-14 max-w-full object-contain pixelated"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
              <div className="text-[10px] text-red-200 truncate" title={vfx.label}>
                {vfx.label}
              </div>
              <div className="flex items-center justify-between text-[9px] text-slate-400">
                <span>
                  {vfx.width}×{vfx.height}
                </span>
                <button
                  type="button"
                  onClick={() => triggerDownload(vfx.file, `${vfx.key}.png`)}
                  className="text-red-300 hover:text-red-200 inline-flex items-center gap-0.5 cursor-pointer"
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
            onClick={() => triggerDownload(DRIVE_ASSET_MANIFEST_URL, 'drive_manifest.json')}
            className="w-full py-1.5 px-3 bg-red-600/85 hover:bg-red-500 border border-red-300 text-white font-mono font-bold text-[10px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>DOWNLOAD manifest.json</span>
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-56 overflow-y-auto pr-1">
            {DRIVE_POSE_LIST.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => triggerDownload(p.file, `${p.key}.png`)}
                className="flex items-center justify-between px-2 py-1 bg-[#1A0D0E] hover:bg-red-950/55 border border-red-500/20 text-left text-[10px] text-slate-200 cursor-pointer"
              >
                <span className="truncate">{p.key}.png</span>
                <span className="text-red-300 shrink-0 ml-2">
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

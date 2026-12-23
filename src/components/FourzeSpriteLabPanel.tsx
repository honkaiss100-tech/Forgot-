import React, { useEffect, useState } from 'react';
import { Crosshair, Download, Pause, Play } from 'lucide-react';
import {
  FOURZE_BASE_FRAME_LIST,
  FOURZE_FINISHER_FRAME_LIST,
  FOURZE_SOURCE_SHEETS,
  FourzeFrameAsset,
} from '../data/fourzeSpriteAssets';
import { soundFx } from '../utils/soundFx';

// Variable playback duration per finisher frame to match real Limit Break rhythm
function getFinisherFrameDurationMs(idx: number): number {
  if (idx === 16 || idx === 17) return 260; // F17–F18 dive kick hold
  if (idx === 18 || idx === 19) return 320; // F19–F20 impact burst
  if (idx === 23) return 520; // F24 UCHUU KITAAA!! victory hold
  if (idx >= 9 && idx <= 12) return 165; // Rocket ascent
  return 185;
}

const FramePreview: React.FC<{
  frame: FourzeFrameAsset;
  displayHeight: number;
  showAnchors?: boolean;
}> = ({ frame, displayHeight, showAnchors = false }) => {
  const scale = displayHeight / 128;
  const w = Math.round(frame.width * scale);
  const h = Math.round(frame.height * scale);

  return (
    <div className="relative flex items-center justify-center" style={{ width: w, height: h }}>
      <img
        src={frame.file}
        alt={frame.label}
        draggable={false}
        style={{ width: w, height: h, imageRendering: 'pixelated' }}
        className="max-w-none select-none pointer-events-none"
      />
      {showAnchors && frame.rocketNozzleAnchor && (
        <span
          title="Rocket Nozzle Anchor (Right Arm)"
          className="absolute w-2.5 h-2.5 rounded-full bg-orange-400 border border-white shadow-[0_0_6px_#F97316] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            left: `${frame.rocketNozzleAnchor[0] * 100}%`,
            top: `${frame.rocketNozzleAnchor[1] * 100}%`,
          }}
        />
      )}
      {showAnchors && frame.drillTipAnchor && (
        <span
          title="Drill Tip Anchor (Left Leg)"
          className="absolute w-2.5 h-2.5 rounded-full bg-sky-400 border border-white shadow-[0_0_6px_#38BDF8] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            left: `${frame.drillTipAnchor[0] * 100}%`,
            top: `${frame.drillTipAnchor[1] * 100}%`,
          }}
        />
      )}
    </div>
  );
};

export const FourzeSpriteLabPanel: React.FC = () => {
  const [section, setSection] = useState<'FINISHER' | 'BASE' | 'SHEETS'>('FINISHER');
  const [finIdx, setFinIdx] = useState(16); // start on iconic F17 Rider Rocket Drill Kick
  const [baseIdx, setBaseIdx] = useState(0); // start on B01 Idle
  const [playing, setPlaying] = useState(false);
  const [showAnchors, setShowAnchors] = useState(false);

  useEffect(() => {
    if (!playing || section !== 'FINISHER') return;
    const timer = window.setTimeout(() => {
      setFinIdx((prev) => (prev + 1) % FOURZE_FINISHER_FRAME_LIST.length);
    }, getFinisherFrameDurationMs(finIdx));
    return () => window.clearTimeout(timer);
  }, [playing, section, finIdx]);

  const currentFin = FOURZE_FINISHER_FRAME_LIST[finIdx] ?? FOURZE_FINISHER_FRAME_LIST[0];
  const currentBase = FOURZE_BASE_FRAME_LIST[baseIdx] ?? FOURZE_BASE_FRAME_LIST[0];

  return (
    <div className="pt-2 border-t border-sky-500/35 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-mono font-bold text-sky-300 tracking-wide">
          FOURZE BASE STATES · 128PX SPRITES (R-ARM ROCKET · L-LEG DRILL)
        </div>
        <div className="flex items-center gap-1">
          {(['FINISHER', 'BASE', 'SHEETS'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                soundFx.tap();
                setPlaying(false);
                setSection(tab);
              }}
              className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                section === tab
                  ? 'bg-sky-500 text-[#050C14] border-white'
                  : 'bg-[#0B0E1A] text-slate-300 border-[#28314D] hover:border-orange-400/60'
              }`}
            >
              {tab === 'FINISHER' ? 'Finisher 24F' : tab === 'BASE' ? 'Base 24F' : 'Source Sheets'}
            </button>
          ))}
        </div>
      </div>

      {section === 'FINISHER' && (
        <div className="bg-[#070D18] border border-sky-500/30 p-2.5 space-y-2">
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="relative shrink-0 w-[164px] h-[164px] flex items-center justify-center bg-[#0B1528] border border-orange-500/35 overflow-hidden">
              <FramePreview frame={currentFin} displayHeight={132} showAnchors={showAnchors} />
              <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-orange-300">
                {currentFin.key}
              </span>
              {currentFin.phaseLabel && (
                <span className="absolute bottom-1 inset-x-1 text-center text-[8px] font-mono font-bold text-sky-300 bg-black/65 py-0.5">
                  {currentFin.phaseLabel}
                </span>
              )}
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-white font-bold">{currentFin.label}</span>
                <span className="text-slate-400">
                  {currentFin.width}×{currentFin.height}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={FOURZE_FINISHER_FRAME_LIST.length - 1}
                value={finIdx}
                onChange={(e) => {
                  setPlaying(false);
                  setFinIdx(Number(e.target.value));
                }}
                className="w-full accent-orange-500 cursor-pointer"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    soundFx.tap();
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-500 hover:bg-sky-400 text-[#050C14] text-[10px] font-mono font-bold cursor-pointer"
                >
                  {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  onClick={() => setShowAnchors((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showAnchors
                      ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                      : 'bg-[#0E121F] border-[#2C3552] text-slate-300'
                  }`}
                >
                  <Crosshair className="w-3 h-3" />
                  <span>Module Anchors</span>
                </button>
                {currentFin.hasRocket && (
                  <span className="px-1.5 py-0.5 text-[9px] font-mono bg-orange-500/15 border border-orange-400/50 text-orange-200">
                    Rocket R-Arm
                  </span>
                )}
                {currentFin.hasDrill && (
                  <span className="px-1.5 py-0.5 text-[9px] font-mono bg-sky-500/15 border border-sky-400/50 text-sky-200">
                    Drill L-Leg
                  </span>
                )}
              </div>
              <div className="grid grid-cols-8 sm:grid-cols-12 gap-1 pt-1">
                {FOURZE_FINISHER_FRAME_LIST.map((f, idx) => (
                  <button
                    key={f.key}
                    onClick={() => {
                      soundFx.tap();
                      setPlaying(false);
                      setFinIdx(idx);
                    }}
                    className={`py-0.5 text-[9px] font-mono font-bold border cursor-pointer ${
                      idx === finIdx
                        ? 'bg-orange-500 text-[#050C14] border-white'
                        : 'bg-[#0B1120] text-slate-300 border-[#28314D] hover:border-sky-400/70'
                    }`}
                  >
                    {f.index}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'BASE' && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-center bg-[#070D18] border border-sky-500/30 p-2.5">
          <div className="relative shrink-0 w-[144px] h-[144px] flex items-center justify-center bg-[#0B1528] border border-sky-500/35">
            <FramePreview frame={currentBase} displayHeight={122} showAnchors={showAnchors} />
            <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-sky-300">
              {currentBase.key}
            </span>
          </div>
          <div className="flex-1 w-full space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-white font-bold">{currentBase.label}</span>
              <span className="text-slate-400">
                {currentBase.width}×{currentBase.height}px
              </span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-1">
              {FOURZE_BASE_FRAME_LIST.map((f, idx) => (
                <button
                  key={f.key}
                  onClick={() => {
                    soundFx.tap();
                    setBaseIdx(idx);
                  }}
                  title={f.label}
                  className={`p-1 border flex flex-col items-center justify-center cursor-pointer ${
                    idx === baseIdx
                      ? 'bg-sky-500/25 border-orange-400 text-white'
                      : 'bg-[#0E1526] border-[#28314D] text-slate-300 hover:border-sky-400/60'
                  }`}
                >
                  <img
                    src={f.file}
                    alt={f.label}
                    draggable={false}
                    className="w-8 h-8 object-contain pointer-events-none"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <span className="text-[8px] font-mono">{f.key}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'SHEETS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {Object.values(FOURZE_SOURCE_SHEETS).map((sheet) => (
            <div
              key={sheet.file}
              className="bg-[#070D18] border border-sky-500/25 p-2 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-sky-300 font-bold truncate">{sheet.label}</span>
                <a
                  href={sheet.file}
                  download={sheet.downloadName}
                  className="inline-flex items-center gap-1 text-orange-300 hover:text-white shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </a>
              </div>
              <div className="bg-[#0B1528] border border-white/10 p-1.5 flex items-center justify-center min-h-[96px]">
                <img
                  src={sheet.file}
                  alt={sheet.label}
                  className="max-h-[120px] w-auto object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

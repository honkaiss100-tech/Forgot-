import React, { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import { GaimAnimPose } from '../data/gaimAnimSprites';
import { GAIM_FINISHER_TIMELINE, GaimFxSpriteKey } from '../data/gaimFinisherSprites';
import {
  drawGaimFxFrame,
  drawGaimPoseFrame,
  drawGaimTimelineFrame,
} from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';

const GAIM_POSES: Array<{ key: GaimAnimPose; label: string }> = [
  { key: 'IDLE', label: '01 Idle' },
  { key: 'RUN', label: '02 Run' },
  { key: 'MUSOU_SABER', label: '03 Musou Saber' },
  { key: 'DAIDAIMARU', label: '04 Daidaimaru' },
  { key: 'DODGE', label: '05 Dodge' },
  { key: 'HURT', label: '06 Hurt' },
  { key: 'NAGINATA', label: '07 Naginata' },
  { key: 'BURAI_KICK', label: '08 Burai Kick' },
];

const GAIM_EXPORT_SHEETS = [
  { file: 'gaim_keyposes_sheet.png', label: '2×4 Key Poses (Clean)' },
  { file: 'gaim_inbetweens_sheet.png', label: '16 In-Betweens (8×2)' },
  { file: 'gaim_fx_sheet.png', label: 'FX & Blue Scarf (5×2)' },
];

const FxCanvas: React.FC<{ fxKey: GaimFxSpriteKey; w: number; h: number }> = ({ fxKey, w, h }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawGaimFxFrame(ctx, w, h, fxKey);
  }, [fxKey, w, h]);
  return <canvas ref={ref} width={w} height={h} style={{ imageRendering: 'pixelated', width: w, height: h }} />;
};

const BodyCanvas: React.FC<{ idx?: number; pose?: GaimAnimPose; size: number }> = ({
  idx,
  pose,
  size,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    if (pose) drawGaimPoseFrame(ctx, size, size, pose, { showShadow: true });
    else drawGaimTimelineFrame(ctx, size, size, idx ?? 0, { showShadow: true });
  }, [idx, pose, size]);
  return <canvas ref={ref} width={size} height={size} style={{ imageRendering: 'pixelated', width: size, height: size }} />;
};

export const GaimSpriteLabPanel: React.FC = () => {
  const [section, setSection] = useState<'TIMELINE' | 'KEYS' | 'SHEETS'>('TIMELINE');
  const [frameIdx, setFrameIdx] = useState(14); // start preview on canonical Burai Kick
  const [playing, setPlaying] = useState(false);
  const [selectedPose, setSelectedPose] = useState<GaimAnimPose>('IDLE');
  const [showBody, setShowBody] = useState(true);
  const [showScarf, setShowScarf] = useState(true);
  const [showFx, setShowFx] = useState(true);

  useEffect(() => {
    if (!playing || section !== 'TIMELINE') return;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % GAIM_FINISHER_TIMELINE.length);
    }, 170);
    return () => window.clearInterval(timer);
  }, [playing, section]);

  const current = GAIM_FINISHER_TIMELINE[frameIdx] ?? GAIM_FINISHER_TIMELINE[0];
  const scarfFxKey: GaimFxSpriteKey =
    current.scarfVariant === 'C'
      ? 'BLUE_SCARF_C'
      : current.scarfVariant === 'B'
        ? 'BLUE_SCARF_B'
        : 'BLUE_SCARF_A';

  return (
    <div className="pt-2 border-t border-orange-500/35 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-mono font-bold text-orange-300 tracking-wide">
          GAIM ORANGE ARMS · BURAI KICK (24F · SQUASH)
        </div>
        <div className="flex items-center gap-1">
          {(['TIMELINE', 'KEYS', 'SHEETS'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                soundFx.tap();
                setSection(tab);
              }}
              className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                section === tab
                  ? 'bg-orange-500 text-[#0B0C14] border-white'
                  : 'bg-[#0B0E1A] text-slate-300 border-[#28314D] hover:border-orange-400/60'
              }`}
            >
              {tab === 'TIMELINE' ? '24f Playback' : tab === 'KEYS' ? '8 Key Poses' : 'PNG Sheets'}
            </button>
          ))}
        </div>
      </div>

      {section === 'TIMELINE' && (
        <div className="bg-[#080C18] border border-orange-500/30 p-2.5 space-y-2">
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="relative shrink-0 w-[156px] h-[156px] flex items-center justify-center bg-[#0F172A] border border-blue-500/30 overflow-hidden">
              {showFx && frameIdx >= 11 && frameIdx <= 15 && (
                <div className="absolute inset-0 flex items-center justify-center z-0 opacity-75">
                  <FxCanvas fxKey="ORANGE_SLICE_RING" w={122} h={122} />
                </div>
              )}
              {showScarf && (
                <div
                  className="absolute z-0 pointer-events-none opacity-90"
                  style={{
                    left: current.scarfVariant === 'C' ? 2 : 12,
                    top: current.scarfVariant === 'C' ? 38 : 44,
                    transform: current.scarfVariant === 'C' ? 'rotate(-16deg)' : 'rotate(-4deg)',
                  }}
                >
                  <FxCanvas fxKey={scarfFxKey} w={56} h={32} />
                </div>
              )}
              {showBody && (
                <div className="relative z-10">
                  <BodyCanvas idx={frameIdx} size={134} />
                </div>
              )}
              {showFx && frameIdx >= 3 && frameIdx <= 5 && (
                <div className="absolute bottom-6 z-20">
                  <FxCanvas fxKey="LOCKSEED_RING" w={98} h={52} />
                </div>
              )}
              {showFx && (frameIdx === 6 || frameIdx === 7) && (
                <div className="absolute right-0 top-6 z-20">
                  <FxCanvas fxKey="SABER_SLASH_ARC" w={58} h={72} />
                </div>
              )}
              {showFx && frameIdx >= 15 && frameIdx <= 18 && (
                <div className="absolute right-0 top-12 z-20">
                  <FxCanvas fxKey="ORANGE_SLICE_DISC" w={52} h={52} />
                </div>
              )}
              {showFx && frameIdx >= 17 && frameIdx <= 19 && (
                <div className="absolute right-0 bottom-5 z-30">
                  <FxCanvas fxKey="BURAI_IMPACT_BURST" w={60} h={60} />
                </div>
              )}
              {showFx && frameIdx >= 20 && frameIdx <= 21 && (
                <div className="absolute bottom-1 z-30">
                  <FxCanvas fxKey="DUST_PUFF" w={82} h={40} />
                </div>
              )}
              <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-orange-300 z-30">
                F{String(frameIdx + 1).padStart(2, '0')}
              </span>
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-orange-300 font-bold">{current.label}</span>
                <span className="text-blue-300">
                  {current.isKeyPose ? 'KEY POSE' : 'IN-BETWEEN'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={GAIM_FINISHER_TIMELINE.length - 1}
                value={frameIdx}
                onChange={(e) => {
                  setPlaying(false);
                  setFrameIdx(Number(e.target.value));
                }}
                className="w-full accent-orange-500 cursor-pointer"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    soundFx.tap();
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-500 hover:bg-orange-400 text-[#0B0C14] text-[10px] font-mono font-bold cursor-pointer"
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
                  onClick={() => setShowScarf((v) => !v)}
                  className={`px-1.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showScarf ? 'bg-blue-500/20 border-blue-400 text-blue-200' : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  Scarf
                </button>
                <button
                  onClick={() => setShowFx((v) => !v)}
                  className={`px-1.5 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showFx ? 'bg-orange-500/20 border-orange-400 text-orange-200' : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  FX
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'KEYS' && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-center bg-[#080C18] border border-orange-500/30 p-2.5">
          <div className="shrink-0 w-[132px] h-[132px] flex items-center justify-center bg-[#0F172A] border border-orange-500/35">
            <BodyCanvas pose={selectedPose} size={122} />
          </div>
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full">
            {GAIM_POSES.map((p) => (
              <button
                key={p.key}
                onClick={() => {
                  soundFx.tap();
                  setSelectedPose(p.key);
                }}
                className={`px-2 py-1.5 text-[10px] font-mono font-bold border cursor-pointer ${
                  selectedPose === p.key
                    ? 'bg-orange-500/25 border-amber-300 text-white'
                    : 'bg-[#101624] border-[#28314D] text-slate-300 hover:border-orange-400/60'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'SHEETS' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {GAIM_EXPORT_SHEETS.map((sheet) => (
            <div
              key={sheet.file}
              className="bg-[#080C18] border border-orange-500/25 p-2 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-orange-300 font-bold truncate">{sheet.label}</span>
                <a
                  href={`/assets/sprites/${sheet.file}`}
                  download={sheet.file}
                  className="inline-flex items-center gap-1 text-blue-300 hover:text-white shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </a>
              </div>
              <div className="bg-[#0F172A] border border-white/10 p-1 flex items-center justify-center min-h-[64px]">
                <img
                  src={`/assets/sprites/${sheet.file}`}
                  alt={sheet.label}
                  className="max-h-[84px] w-auto object-contain"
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

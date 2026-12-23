import React, { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import {
  WIZARD_STRIKE_TIMELINE,
  WizardFxSpriteKey,
  WizardKeyPoseId,
} from '../data/wizardFinisherSprites';
import {
  drawWizardFxFrame,
  drawWizardPoseFrame,
  drawWizardTimelineFrame,
} from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';

const WIZARD_KEY_POSE_LIST: Array<{ key: WizardKeyPoseId; label: string }> = [
  { key: 'KEY_01_RING_SCAN', label: '01 Ring Scan' },
  { key: 'KEY_02_CIRCLE_STMP', label: '02 Circle' },
  { key: 'KEY_03_MAGIC_CHRG', label: '03 Charge' },
  { key: 'KEY_04_PORTAL_LEAP', label: '04 Leap' },
  { key: 'KEY_05_STRIKE_KICK', label: '05 Strike Kick' },
  { key: 'KEY_06_IMPACT_DROP', label: '06 Impact' },
  { key: 'KEY_07_COAT_LAND', label: '07 Land' },
  { key: 'KEY_08_SHOWTIME', label: '08 Showtime' },
];

const WIZARD_EXPORT_SHEETS = [
  { file: 'wizard_strike_keyposes_sheet.png', label: '2×4 Key Poses (Clean)' },
  { file: 'wizard_strike_inbetweens_sheet.png', label: '16 In-Betweens (8×2)' },
  { file: 'wizard_battle_sheet.png', label: 'Battle Poses (3×3)' },
  { file: 'wizard_fx_sheet.png', label: 'Separate FX (3×2)' },
];

const FxCanvas: React.FC<{ fxKey: WizardFxSpriteKey; w: number; h: number }> = ({ fxKey, w, h }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawWizardFxFrame(ctx, w, h, fxKey);
  }, [fxKey, w, h]);
  return <canvas ref={ref} width={w} height={h} style={{ imageRendering: 'pixelated', width: w, height: h }} />;
};

const BodyFrameCanvas: React.FC<{ idx?: number; keyPose?: WizardKeyPoseId; size: number }> = ({
  idx,
  keyPose,
  size,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    if (keyPose) {
      drawWizardPoseFrame(ctx, size, size, keyPose, { isKeyPose: true, showShadow: true });
    } else {
      drawWizardTimelineFrame(ctx, size, size, idx ?? 0, { showShadow: true });
    }
  }, [idx, keyPose, size]);
  return <canvas ref={ref} width={size} height={size} style={{ imageRendering: 'pixelated', width: size, height: size }} />;
};

export const WizardSpriteLabPanel: React.FC = () => {
  const [section, setSection] = useState<'TIMELINE' | 'KEYS' | 'SHEETS'>('TIMELINE');
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [selectedKey, setSelectedKey] = useState<WizardKeyPoseId>('KEY_01_RING_SCAN');
  const [showBody, setShowBody] = useState(true);
  const [showFx, setShowFx] = useState(true);

  useEffect(() => {
    if (!playing || section !== 'TIMELINE') return;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % WIZARD_STRIKE_TIMELINE.length);
    }, 170);
    return () => window.clearInterval(timer);
  }, [playing, section]);

  const current = WIZARD_STRIKE_TIMELINE[frameIdx] ?? WIZARD_STRIKE_TIMELINE[0];

  return (
    <div className="pt-2 border-t border-red-500/35 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-mono font-bold text-red-300 tracking-wide">
          WIZARD FLAME STYLE · STRIKE_WIZARD (24 FRAMES)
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
                  ? 'bg-red-600 text-white border-amber-300'
                  : 'bg-[#0B0E1A] text-slate-300 border-[#28314D] hover:border-red-400/60'
              }`}
            >
              {tab === 'TIMELINE' ? '24f Playback' : tab === 'KEYS' ? '8 Key Poses' : 'PNG Sheets'}
            </button>
          ))}
        </div>
      </div>

      {section === 'TIMELINE' && (
        <div className="bg-[#0B0809] border border-red-500/30 p-2.5 space-y-2">
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="relative shrink-0 w-[148px] h-[148px] flex items-center justify-center bg-[#140D10] border border-amber-500/30 overflow-hidden">
              {showFx && frameIdx >= 4 && frameIdx <= 10 && (
                <div className="absolute bottom-2 opacity-95">
                  <FxCanvas fxKey="MAGIC_CIRCLE_GROUND" w={128} h={46} />
                </div>
              )}
              {showFx && frameIdx >= 8 && frameIdx <= 12 && (
                <div className="absolute right-2 opacity-90">
                  <FxCanvas fxKey="MAGIC_PORTAL_GATE" w={56} h={100} />
                </div>
              )}
              {showBody && (
                <div className="relative z-10">
                  <BodyFrameCanvas idx={frameIdx} size={126} />
                </div>
              )}
              {showFx && frameIdx >= 1 && frameIdx <= 4 && (
                <div className="absolute right-3 top-10 z-20">
                  <FxCanvas fxKey="KICK_STRIKE_RING" w={36} h={36} />
                </div>
              )}
              {showFx && frameIdx >= 12 && frameIdx <= 15 && (
                <div className="absolute right-0 bottom-5 z-20">
                  <FxCanvas fxKey="KICK_FLAME_TRAIL" w={84} h={52} />
                </div>
              )}
              {showFx && frameIdx >= 15 && frameIdx <= 18 && (
                <div className="absolute inset-0 flex items-center justify-center z-20">
                  <FxCanvas fxKey="FLAME_BURST" w={118} h={118} />
                </div>
              )}
              {showFx && frameIdx >= 19 && frameIdx <= 21 && (
                <div className="absolute bottom-1 z-20">
                  <FxCanvas fxKey="DUST_PUFF" w={88} h={44} />
                </div>
              )}
              <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-amber-300 z-30">
                F{String(frameIdx + 1).padStart(2, '0')}
              </span>
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-red-300 font-bold">{current.label}</span>
                <span className="text-amber-300">
                  {current.isKeyPose ? 'KEY POSE' : 'IN-BETWEEN'}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={WIZARD_STRIKE_TIMELINE.length - 1}
                value={frameIdx}
                onChange={(e) => {
                  setPlaying(false);
                  setFrameIdx(Number(e.target.value));
                }}
                className="w-full accent-red-500 cursor-pointer"
              />

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    soundFx.tap();
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600/90 hover:bg-red-500 text-white text-[10px] font-mono font-bold cursor-pointer"
                >
                  {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  onClick={() => {
                    soundFx.tap();
                    setShowBody((v) => !v);
                  }}
                  className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showBody
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  Body: {showBody ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => {
                    soundFx.tap();
                    setShowFx((v) => !v);
                  }}
                  className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    showFx
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#0E121F] border-[#2C3552] text-slate-400'
                  }`}
                >
                  FX Layer: {showFx ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'KEYS' && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-center bg-[#0B0809] border border-red-500/30 p-2.5">
          <div className="shrink-0 w-[132px] h-[132px] flex items-center justify-center bg-[#140D10] border border-red-500/35">
            <BodyFrameCanvas keyPose={selectedKey} size={122} />
          </div>
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full">
            {WIZARD_KEY_POSE_LIST.map((kp) => (
              <button
                key={kp.key}
                onClick={() => {
                  soundFx.tap();
                  setSelectedKey(kp.key);
                }}
                className={`px-2 py-1.5 text-[10px] font-mono font-bold border cursor-pointer ${
                  selectedKey === kp.key
                    ? 'bg-red-500/25 border-amber-300 text-amber-100'
                    : 'bg-[#10101A] border-[#28314D] text-slate-300 hover:border-red-400/60'
                }`}
              >
                {kp.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'SHEETS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {WIZARD_EXPORT_SHEETS.map((sheet) => (
            <div
              key={sheet.file}
              className="bg-[#0B0809] border border-red-500/25 p-2 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-red-300 font-bold">{sheet.label}</span>
                <a
                  href={`/assets/sprites/${sheet.file}`}
                  download={sheet.file}
                  className="inline-flex items-center gap-1 text-amber-300 hover:text-white"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </a>
              </div>
              <div className="bg-[#140D10] border border-white/10 p-1 flex items-center justify-center min-h-[64px]">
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

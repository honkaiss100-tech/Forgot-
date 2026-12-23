import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { WAnimPose } from '../data/wAnimSprites';
import { WFinisherPose, WFxSpriteKey } from '../data/wFinisherSprites';
import { drawWFxFrame, drawWPoseFrame } from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';

const W_ANIM_POSES: Array<{ key: WAnimPose; label: string }> = [
  { key: 'IDLE', label: 'IDLE' },
  { key: 'RUN', label: 'RUN' },
  { key: 'ATTACK', label: 'ATTACK' },
  { key: 'KICK', label: 'KICK' },
  { key: 'DODGE', label: 'DODGE' },
  { key: 'HURT', label: 'HURT' },
  { key: 'GUARD', label: 'GUARD' },
  { key: 'SKILL', label: 'SKILL' },
  { key: 'MEMORY_CHANGE', label: 'MEMORY CHG' },
  { key: 'FINISHER', label: 'FINISHER' },
];

const W_STORY_FRAMES: Array<{ num: string; title: string; pose: WFinisherPose; dualSplit?: boolean }> = [
  { num: '01', title: 'Memory Act.', pose: 'MAX_DRIVE' },
  { num: '02', title: 'Energy Charge', pose: 'SIG_POSE' },
  { num: '03', title: 'Jump Lift', pose: 'CYCLONE_LIFT' },
  { num: '04', title: 'Body Split', pose: 'VERTICAL_SPLIT' },
  { num: '05', title: 'Cyclone Half', pose: 'CYCLONE_HALF' },
  { num: '06', title: 'Joker Half', pose: 'JOKER_HALF' },
  { num: '07', title: 'Dual Kick', pose: 'DUAL_KICK' },
  { num: '08', title: 'Impact Explo', pose: 'DUAL_EXPLO' },
  { num: '09', title: 'Landing', pose: 'LANDING_FINISH' },
  { num: '10', title: 'Finish Pose', pose: 'SIG_POSE' },
];

const W_FX_KEYS: Array<{ key: WFxSpriteKey; label: string }> = [
  { key: 'CYCLONE_TORNADO', label: 'Cyclone Tornado' },
  { key: 'JOKER_ARC', label: 'Joker Arc' },
  { key: 'DUAL_SHOCKWAVE', label: 'Dual Shockwave' },
  { key: 'DUST_PUFF', label: 'Dust Puff' },
];

const W_EXPORT_SHEETS = [
  { file: 'w_model_sheet.png', label: 'Model Sheet (4×1)' },
  { file: 'w_anim_sheet.png', label: 'Anim Sheet (5×2)' },
  { file: 'w_joker_extreme_sheet.png', label: 'Joker Extreme (5×2)' },
  { file: 'w_fx_sheet.png', label: 'FX Sheet (4×1)' },
];

const WCanvasPreview: React.FC<{
  pose?: WAnimPose | WFinisherPose;
  isFinisher?: boolean;
  fxKey?: WFxSpriteKey;
  size?: number;
}> = ({ pose, isFinisher = false, fxKey, size = 124 }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (fxKey) {
      drawWFxFrame(ctx, size, size, fxKey);
    } else if (pose) {
      drawWPoseFrame(ctx, size, size, pose, { isFinisherPose: isFinisher, showShadow: true });
    }
  }, [pose, isFinisher, fxKey, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ imageRendering: 'pixelated', width: size, height: size }}
    />
  );
};

export const WSpriteLabPanel: React.FC = () => {
  const [section, setSection] = useState<'ANIM' | 'ULT' | 'FX' | 'SHEETS'>('ANIM');
  const [selectedAnim, setSelectedAnim] = useState<WAnimPose>('IDLE');
  const [selectedStoryIdx, setSelectedStoryIdx] = useState(0);
  const [selectedFx, setSelectedFx] = useState<WFxSpriteKey>('CYCLONE_TORNADO');

  const currentStory = W_STORY_FRAMES[selectedStoryIdx];

  return (
    <div className="pt-2 border-t border-emerald-500/30 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-mono font-bold text-emerald-300 tracking-wide">
          KAMEN RIDER W · CYCLONEJOKER PIXEL LAB (64px)
        </div>
        <div className="flex items-center gap-1">
          {(['ANIM', 'ULT', 'FX', 'SHEETS'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                soundFx.tap();
                setSection(tab);
              }}
              className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                section === tab
                  ? 'bg-emerald-500 text-[#05100A] border-emerald-300'
                  : 'bg-[#0B0E1A] text-slate-300 border-[#28314D] hover:border-purple-400/60'
              }`}
            >
              {tab === 'ANIM' ? '10 Poses' : tab === 'ULT' ? 'Joker Extreme' : tab === 'FX' ? 'FX' : 'PNG Sheets'}
            </button>
          ))}
        </div>
      </div>

      {section === 'ANIM' && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-center bg-[#090D16] border border-[#232B42] p-2.5">
          <div className="shrink-0 w-[132px] h-[132px] flex items-center justify-center bg-[#111728] border border-emerald-500/30">
            <WCanvasPreview pose={selectedAnim} size={124} />
          </div>
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-1.5 w-full">
            {W_ANIM_POSES.map((p) => (
              <button
                key={p.key}
                onClick={() => {
                  soundFx.tap();
                  setSelectedAnim(p.key);
                }}
                className={`px-1.5 py-1.5 text-[10px] font-mono font-bold border cursor-pointer ${
                  selectedAnim === p.key
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-[#0D111E] border-[#252D46] text-slate-300 hover:border-purple-400/50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'ULT' && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-center bg-[#090D16] border border-[#232B42] p-2.5">
          <div className="shrink-0 w-[132px] h-[132px] flex flex-col items-center justify-center bg-[#111728] border border-purple-500/40 relative">
            <WCanvasPreview pose={currentStory.pose} isFinisher size={122} />
            <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-emerald-300">
              {currentStory.num}
            </span>
          </div>
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-1.5 w-full">
            {W_STORY_FRAMES.map((frame, idx) => (
              <button
                key={frame.num}
                onClick={() => {
                  soundFx.tap();
                  setSelectedStoryIdx(idx);
                }}
                className={`px-1.5 py-1.5 text-left border cursor-pointer ${
                  selectedStoryIdx === idx
                    ? 'bg-purple-500/20 border-purple-400 text-purple-100'
                    : 'bg-[#0D111E] border-[#252D46] text-slate-300 hover:border-emerald-400/50'
                }`}
              >
                <div className="text-[9px] font-mono text-emerald-300">{frame.num}</div>
                <div className="text-[10px] font-mono font-bold truncate">{frame.title}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'FX' && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-center bg-[#090D16] border border-[#232B42] p-2.5">
          <div className="shrink-0 w-[124px] h-[124px] flex items-center justify-center bg-[#111728] border border-emerald-500/30">
            <WCanvasPreview fxKey={selectedFx} size={112} />
          </div>
          <div className="flex-1 grid grid-cols-2 gap-1.5 w-full">
            {W_FX_KEYS.map((fx) => (
              <button
                key={fx.key}
                onClick={() => {
                  soundFx.tap();
                  setSelectedFx(fx.key);
                }}
                className={`px-2 py-2 text-[10px] font-mono font-bold border cursor-pointer ${
                  selectedFx === fx.key
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-[#0D111E] border-[#252D46] text-slate-300 hover:border-purple-400/50'
                }`}
              >
                {fx.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'SHEETS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {W_EXPORT_SHEETS.map((sheet) => (
            <div
              key={sheet.file}
              className="bg-[#090D16] border border-[#232B42] p-2 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-emerald-300 font-bold">{sheet.label}</span>
                <a
                  href={`/assets/sprites/${sheet.file}`}
                  download={sheet.file}
                  className="inline-flex items-center gap-1 text-purple-300 hover:text-white"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </a>
              </div>
              <div className="bg-[#111728] border border-white/10 p-1 flex items-center justify-center min-h-[64px]">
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

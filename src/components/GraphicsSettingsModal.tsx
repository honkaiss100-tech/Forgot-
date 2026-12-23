import React from 'react';
import {
  Check,
  Eye,
  Film,
  Gauge,
  Layers,
  MonitorSmartphone,
  Play,
  RotateCcw,
  Sparkles,
  Vibrate,
  X,
} from 'lucide-react';
import { GraphicsFpsCap, GraphicsQuality, GraphicsSettings, TransitionMode } from '../types/game';
import {
  detectRecommendedQuality,
  getRecommendedGraphicsSettings,
  GRAPHICS_PRESETS,
} from '../utils/graphicsSettings';
import { soundFx } from '../utils/soundFx';

interface GraphicsSettingsModalProps {
  open: boolean;
  settings: GraphicsSettings;
  onChange: (next: GraphicsSettings) => void;
  onPreviewTransition: () => void;
  onClose: () => void;
}

const PRESET_OPTIONS: Array<{
  id: GraphicsQuality;
  label: string;
  tag: string;
  summary: string;
  activeClass: string;
}> = [
  {
    id: 'LOW',
    label: 'ลื่นสุด',
    tag: 'LOW · 30 FPS',
    summary: 'ปิดเบลอ แสงฟุ้ง และสั่นจอ ลดโหลด GPU เหมาะกับมือถือสเปกประหยัด',
    activeClass: 'bg-emerald-500/15 border-emerald-400 text-white',
  },
  {
    id: 'MEDIUM',
    label: 'สมดุล',
    tag: 'MEDIUM · 60 FPS',
    summary: 'ปิดเบลอพื้นหลังที่กินเครื่อง แต่คงภาพพิกเซลคมชัดและเอฟเฟกต์ต่อสู้ครบ',
    activeClass: 'bg-cyan-500/15 border-cyan-400 text-white',
  },
  {
    id: 'HIGH',
    label: 'สูงสุด',
    tag: 'HIGH · 60 FPS',
    summary: 'เปิดครบทั้งแสงฟุ้ง เบลอ พารัลแลกซ์ และแอนิเมชันเต็มรูปแบบ',
    activeClass: 'bg-amber-500/15 border-amber-400 text-white',
  },
];

const TRANSITION_OPTIONS: Array<{
  id: TransitionMode;
  label: string;
  hint: string;
}> = [
  { id: 'FULL', label: 'เต็ม 6 จังหวะ', hint: 'ครบทุกซีน' },
  { id: 'FAST', label: 'เร็วกระชับ', hint: 'ประหยัดเวลา' },
  { id: 'OFF', label: 'ปิดทันที', hint: 'เปลี่ยนหน้าไวสุด' },
];

interface ToggleRowProps {
  title: string;
  subtitle: string;
  enabled: boolean;
  icon: React.ReactNode;
  onToggle: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ title, subtitle, enabled, icon, onToggle }) => (
  <div className="bg-[#0B0D17] border border-[#28314A] p-3 flex items-center justify-between gap-3">
    <div className="flex items-start gap-2.5 min-w-0">
      <div className="w-8 h-8 bg-[#171D30] border border-[#2F3A59] flex items-center justify-center shrink-0 mt-0.5">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs sm:text-sm font-bold text-white leading-tight">{title}</div>
        <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{subtitle}</div>
      </div>
    </div>

    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => {
        soundFx.tap();
        onToggle();
      }}
      className={`min-h-[38px] px-3 py-1.5 text-xs font-mono font-bold pixel-btn cursor-pointer shrink-0 whitespace-nowrap ${
        enabled
          ? 'bg-emerald-500 hover:bg-emerald-400 text-[#090A0F]'
          : 'bg-[#1D243B] hover:bg-[#27314F] text-slate-300'
      }`}
    >
      {enabled ? 'ON · เปิด' : 'OFF · ปิด'}
    </button>
  </div>
);

export const GraphicsSettingsModal: React.FC<GraphicsSettingsModalProps> = ({
  open,
  settings,
  onChange,
  onPreviewTransition,
  onClose,
}) => {
  if (!open) return null;

  const recommendedQuality = detectRecommendedQuality();

  const applyPreset = (quality: GraphicsQuality) => {
    soundFx.tap();
    onChange({ ...GRAPHICS_PRESETS[quality] });
  };

  const updateField = (patch: Partial<GraphicsSettings>) => {
    onChange({
      ...settings,
      ...patch,
    });
  };

  const handleClose = () => {
    soundFx.tap();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ตั้งค่ากราฟิกและความลื่นไหล"
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[94dvh] flex flex-col bg-[#121424] pixel-frame-gold overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="compact-modal-header px-4 py-3 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MonitorSmartphone className="w-4 h-4 text-cyan-300 shrink-0" />
            <span
              className="text-sm sm:text-base font-bold text-amber-300 tracking-wider truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              GRAPHICS · ตั้งค่ากราฟิก
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[36px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>ปิด</span>
          </button>
        </div>

        {/* Body */}
        <div className="compact-modal-body p-3.5 sm:p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* 1. Quality Preset */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">ระดับกราฟิก (Quality Preset)</span>
              <span className="text-[11px] text-slate-400">
                แนะนำสำหรับเครื่องนี้: <strong className="text-cyan-300">{recommendedQuality}</strong>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESET_OPTIONS.map((opt) => {
                const isActive = settings.quality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => applyPreset(opt.id)}
                    className={`p-2.5 border text-left transition-colors cursor-pointer min-h-[78px] flex flex-col justify-between ${
                      isActive
                        ? opt.activeClass
                        : 'bg-[#0B0D17] hover:bg-[#151A2E] border-[#28314A] text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold whitespace-nowrap">{opt.label}</span>
                        {isActive && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5 tabular-nums">
                        {opt.tag}
                      </div>
                    </div>
                    <p className="text-[10.5px] text-slate-300 leading-snug mt-1.5">{opt.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Frame Rate Cap */}
          <div className="bg-[#0B0D17] border border-[#28314A] p-3 space-y-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 bg-[#171D30] border border-[#2F3A59] flex items-center justify-center shrink-0 mt-0.5">
                <Gauge className="w-4 h-4 text-cyan-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white leading-tight">
                  จำกัดเฟรมเรต (Frame Rate)
                </div>
                <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                  เลือก 30 FPS เพื่อช่วยประหยัดแบตเตอรี่และลดเครื่องร้อนบนมือถือ
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([30, 60] as GraphicsFpsCap[]).map((fps) => {
                const active = settings.fpsCap === fps;
                return (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      updateField({ fpsCap: fps });
                    }}
                    className={`min-h-[40px] px-3 py-1.5 border text-xs font-mono font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-[#121629] hover:bg-[#19203A] border-[#2C3654] text-slate-300'
                    }`}
                  >
                    {fps} FPS {fps === 30 ? '· ประหยัดแบต' : '· ลื่นไหล'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Scene Transition Mode + Live Preview */}
          <div className="bg-[#0B0D17] border border-[#28314A] p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 bg-[#171D30] border border-[#2F3A59] flex items-center justify-center shrink-0 mt-0.5">
                  <Film className="w-4 h-4 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white leading-tight">
                    แอนิเมชันเปลี่ยนฉาก (Scene Transition)
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    เปลี่ยนด่าน / โหมด Infinite ใช้พิกเซล 16-บิต (Wipe · Sweep · Emblem · Flash · Reveal · Ready) · หน้าโหลดใช้แบบเดิม
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  onPreviewTransition();
                }}
                title="ทดสอบแอนิเมชันเปลี่ยนด่านแบบ 16-บิต"
                className="min-h-[34px] px-2.5 py-1 bg-[#1B2B45] hover:bg-[#243B5E] border border-cyan-400/70 text-cyan-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>ทดสอบ</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {TRANSITION_OPTIONS.map((opt) => {
                const active = settings.transitionMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      updateField({ transitionMode: opt.id });
                    }}
                    className={`min-h-[44px] px-2 py-1.5 border text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-[#121629] hover:bg-[#19203A] border-[#2C3654] text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold whitespace-nowrap">{opt.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Individual GPU Effect Toggles */}
          <ToggleRow
            title="เอฟเฟกต์เบลอ & แสงฟุ้ง (Blur & Glow)"
            subtitle="ปิดเพื่อเพิ่มความลื่นบนมือถือได้มากที่สุด (แนะนำปิดใน iPhone / Android)"
            enabled={settings.blurAndGlow}
            icon={<Eye className="w-4 h-4 text-sky-300" />}
            onToggle={() => updateField({ blurAndGlow: !settings.blurAndGlow })}
          />

          <ToggleRow
            title="สั่นหน้าจอตอนโจมตี (Screen Shake)"
            subtitle="เขย่าฉากเมื่อออกท่าไม้ตายหรือรับดาเมจหนัก"
            enabled={settings.screenShake}
            icon={<Vibrate className="w-4 h-4 text-amber-300" />}
            onToggle={() => updateField({ screenShake: !settings.screenShake })}
          />

          <ToggleRow
            title="แฟลช & คลื่นกระแทกต่อสู้ (Battle VFX)"
            subtitle="เอฟเฟกต์แฟลชเต็มจอและวงแหวน Shockwave ระหว่างสู้"
            enabled={settings.battleVfx}
            icon={<Sparkles className="w-4 h-4 text-rose-300" />}
            onToggle={() => updateField({ battleVfx: !settings.battleVfx })}
          />

          <ToggleRow
            title="ขยับฉากหน้าไตเติ้ล (Title Parallax)"
            subtitle="เอียงพื้นหลังห้องอาเคดตามการเลื่อนเมาส์ (ปิดอัตโนมัติบนจอสัมผัส)"
            enabled={settings.parallax}
            icon={<Layers className="w-4 h-4 text-emerald-300" />}
            onToggle={() => updateField({ parallax: !settings.parallax })}
          />
        </div>

        {/* Footer */}
        <div className="compact-modal-footer px-4 py-3 bg-[#0E101D] border-t-2 border-[#090A0F] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFx.sparkle();
              onChange(getRecommendedGraphicsSettings());
            }}
            className="compact-modal-btn min-h-[38px] px-3 py-1.5 bg-[#1D243B] hover:bg-[#27314F] text-slate-200 text-xs font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
            <span>ค่าแนะนำเครื่องนี้</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="compact-modal-btn min-h-[38px] px-5 py-1.5 bg-gradient-to-r from-[#D9B675] to-[#F3CF86] hover:brightness-105 text-[#090A0F] text-xs font-bold pixel-btn cursor-pointer whitespace-nowrap"
          >
            ตกลง · บันทึกอัตโนมัติ
          </button>
        </div>
      </div>
    </div>
  );
};

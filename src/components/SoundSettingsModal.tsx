import React from 'react';
import {
  Music,
  Repeat,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { BgmTrackMode, SoundSettings, UltimateAudioMode } from '../types/game';
import { DEFAULT_SOUND_SETTINGS, soundFx } from '../utils/soundFx';

const BGM_MODE_OPTIONS: Array<{
  id: BgmTrackMode;
  label: string;
  desc: string;
}> = [
  { id: 'AUTO', label: 'AUTO (แนะนำ)', desc: 'สลับเพลงตู้เกมตามฉากอัตโนมัติ' },
  { id: 'ARCADE_MENU', label: 'ARCADE LOBBY', desc: 'เพลง 16-Bit สบายๆ (122 BPM)' },
  { id: 'ARCADE_BATTLE', label: 'ARCADE STAGE', desc: 'เพลงลุยด่านสุดมัน (148 BPM)' },
  { id: 'ARCADE_BOSS', label: 'BOSS RUSH', desc: 'เพลงสู้บอสเร้าใจ (160 BPM)' },
  { id: 'THEME_MP3', label: 'MAIN THEME', desc: 'เปิดเพลงธีมหลักทั้งเกม' },
  { id: 'OFF', label: 'ปิด BGM', desc: 'เปิดเฉพาะเสียงเอฟเฟกต์' },
];

interface SoundSettingsModalProps {
  open: boolean;
  settings: SoundSettings;
  onChange: (next: SoundSettings) => void;
  onClose: () => void;
}

interface VolumeSliderRowProps {
  id: string;
  title: string;
  subtitle: string;
  value: number;
  disabled: boolean;
  accentClass: string;
  badgeColor: string;
  icon: React.ReactNode;
  onChangeValue: (nextVal: number) => void;
}

const VolumeSliderRow: React.FC<VolumeSliderRowProps> = ({
  id,
  title,
  subtitle,
  value,
  disabled,
  accentClass,
  badgeColor,
  icon,
  onChangeValue,
}) => {
  const pct = Math.round(value * 100);
  const isMuted = disabled || pct === 0;

  return (
    <div className="bg-[#0B0D17] border border-[#28314A] p-3 sm:p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 bg-[#171D30] border border-[#2F3A59] flex items-center justify-center shrink-0 mt-0.5">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-white leading-tight">{title}</div>
            <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{subtitle}</div>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 font-mono font-bold text-xs border shrink-0 tabular-nums ${
            isMuted ? 'bg-slate-900 text-slate-500 border-slate-700' : badgeColor
          }`}
        >
          {isMuted ? 'MUTE' : `${pct}%`}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            const nextVal = pct > 0 ? 0 : 0.85;
            onChangeValue(nextVal);
          }}
          aria-label={`สลับเปิด/ปิด ${title}`}
          className="min-h-[34px] min-w-[34px] bg-[#161B2E] hover:bg-[#222A45] border border-[#323E5E] text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-slate-500" />
          ) : (
            <Volume2 className="w-4 h-4 text-amber-300" />
          )}
        </button>

        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={5}
          value={pct}
          disabled={disabled}
          onChange={(e) => onChangeValue(Number(e.target.value) / 100)}
          className={`w-full h-3 rounded-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${accentClass}`}
        />
      </div>
    </div>
  );
};

export const SoundSettingsModal: React.FC<SoundSettingsModalProps> = ({
  open,
  settings,
  onChange,
  onClose,
}) => {
  if (!open) return null;

  const masterOff = !settings.masterEnabled;
  const ultimateMode: UltimateAudioMode =
    settings.ultimateAudioMode === 'STAGE_START' ? 'STAGE_START' : 'ALWAYS';

  const updateField = (patch: Partial<SoundSettings>) => {
    const next: SoundSettings = {
      ...settings,
      ...patch,
    };
    soundFx.applySettings(next);
    onChange(next);
  };

  const handleClose = () => {
    soundFx.tap();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="ตั้งค่าเสียงเกม"
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[94dvh] flex flex-col bg-[#121424] pixel-frame-gold overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="compact-modal-header px-4 py-3 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#D8FF00] shrink-0" />
            <span
              className="text-sm sm:text-base font-bold text-amber-300 tracking-wider truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SOUND SETTINGS · ตั้งค่าเสียง
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[36px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>ปิด</span>
          </button>
        </div>

        {/* Body */}
        <div className="compact-modal-body p-3.5 sm:p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* Master Enable Banner */}
          <div className="bg-[#181B2E] border border-[#343E63] p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-9 h-9 border flex items-center justify-center shrink-0 ${
                  settings.masterEnabled
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-400 text-rose-300'
                }`}
              >
                {settings.masterEnabled ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </span>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white">
                  ระบบเสียงทั้งหมด (Master Audio)
                </div>
                <div className="text-[11px] text-slate-300">
                  {settings.masterEnabled
                    ? 'เปิดใช้งานเสียงทุกหมวดหมู่ในเกมและทุกโหมด'
                    : 'ปิดเสียงทั้งหมดชั่วคราว (Muted)'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextEnabled = !settings.masterEnabled;
                updateField({ masterEnabled: nextEnabled });
                if (nextEnabled) {
                  window.setTimeout(() => soundFx.tap(), 20);
                }
              }}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-mono font-bold pixel-btn cursor-pointer shrink-0 ${
                settings.masterEnabled
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-[#090A0F]'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              {settings.masterEnabled ? 'ON · เปิด' : 'OFF · ปิด'}
            </button>
          </div>

          {/* 1. Master Volume */}
          <VolumeSliderRow
            id="vol-master"
            title="ระดับเสียงรวม (Master Volume)"
            subtitle="ปรับเพิ่มหรือลดความดังของเสียงทุกชนิดในเกมพร้อมกัน"
            value={settings.masterVolume}
            disabled={masterOff}
            accentClass="accent-[#D8FF00]"
            badgeColor="bg-[#D8FF00]/15 text-[#D8FF00] border-[#D8FF00]/50"
            icon={<Volume2 className="w-4 h-4 text-[#D8FF00]" />}
            onChangeValue={(v) =>
              updateField({ masterVolume: v, masterEnabled: v > 0 ? true : settings.masterEnabled })
            }
          />

          {/* 1.5. Background Music (BGM) Volume & Arcade Track Selector */}
          <VolumeSliderRow
            id="vol-bgm"
            title="เสียงเพลงประกอบ (Arcade BGM & Theme)"
            subtitle="เพลงตู้เกม 16-Bit ทุกฉาก เพลงสู้บอส และเพลงธีมหลัก"
            value={settings.bgmVolume ?? DEFAULT_SOUND_SETTINGS.bgmVolume ?? 0.65}
            disabled={masterOff}
            accentClass="accent-emerald-400"
            badgeColor="bg-emerald-500/20 text-emerald-200 border-emerald-400/60"
            icon={<Music className="w-4 h-4 text-emerald-300" />}
            onChangeValue={(v) => updateField({ bgmVolume: v })}
          />

          <div className="bg-[#0B0D17] border border-[#28314A] p-3 sm:p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 bg-[#171D30] border border-[#2F3A59] flex items-center justify-center shrink-0 mt-0.5">
                  <Music className="w-4 h-4 text-emerald-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white leading-tight">
                    โหมดเพลงตู้เกม (Arcade BGM Track)
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    เลือกสลับเพลงพื้นหลังสไตล์ตู้เกมอาร์เคด หรือปล่อยให้เปลี่ยนตามฉากอัตโนมัติ
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {BGM_MODE_OPTIONS.map((opt) => {
                const activeMode = settings.bgmTrackMode ?? 'AUTO';
                const selected = activeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={masterOff}
                    onClick={() => {
                      soundFx.tap();
                      updateField({ bgmTrackMode: opt.id });
                    }}
                    className={`p-2 border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      selected
                        ? 'bg-emerald-500/20 border-emerald-400 text-white'
                        : 'bg-[#121629] hover:bg-[#19203A] border-[#2C3654] text-slate-300'
                    }`}
                  >
                    <div className="text-[11px] font-mono font-bold truncate leading-tight">
                      {opt.label}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Ultimate & Henshin Volume */}
          <VolumeSliderRow
            id="vol-ultimate"
            title="เสียงท่าไม้ตายและแปลงร่าง (Ultimate & Henshin)"
            subtitle="เสียงไม้ตาย Build Vortex Finish, Ex-Aid, Zeztz และ Hyper Muteki"
            value={settings.ultimateVolume}
            disabled={masterOff}
            accentClass="accent-rose-500"
            badgeColor="bg-rose-500/20 text-rose-200 border-rose-400/60"
            icon={<Zap className="w-4 h-4 text-rose-400" />}
            onChangeValue={(v) => updateField({ ultimateVolume: v })}
          />

          {/* Ultimate Playback Mode Selector */}
          <div className="bg-[#0B0D17] border border-[#28314A] p-3 sm:p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 bg-[#171D30] border border-[#2F3A59] flex items-center justify-center shrink-0 mt-0.5">
                  <Zap className="w-4 h-4 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white leading-tight">
                    การเล่นเสียงท่าไม้ตาย (Ultimate Sound Mode)
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    เลือกให้เล่นเสียงท่าไม้ตายทุกครั้ง หรือเล่นเฉพาะครั้งแรกเมื่อเริ่มด่าน
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  updateField({ ultimateAudioMode: 'ALWAYS' });
                }}
                className={`p-2.5 border text-left transition-colors cursor-pointer ${
                  ultimateMode === 'ALWAYS'
                    ? 'bg-emerald-500/15 border-emerald-400 text-white'
                    : 'bg-[#121629] hover:bg-[#19203A] border-[#2C3654] text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Repeat
                    className={`w-3.5 h-3.5 shrink-0 ${
                      ultimateMode === 'ALWAYS' ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  />
                  <span>เล่นเสียงทุกครั้ง</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                  เปิดเสียงท่าไม้ตายเต็มรูปแบบทุกครั้งที่กดใช้สกิลไม้ตาย
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  updateField({ ultimateAudioMode: 'STAGE_START' });
                }}
                className={`p-2.5 border text-left transition-colors cursor-pointer ${
                  ultimateMode === 'STAGE_START'
                    ? 'bg-amber-500/15 border-amber-400 text-white'
                    : 'bg-[#121629] hover:bg-[#19203A] border-[#2C3654] text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <SkipForward
                    className={`w-3.5 h-3.5 shrink-0 ${
                      ultimateMode === 'STAGE_START' ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  />
                  <span>เฉพาะเริ่มด่าน</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                  เล่นเสียงท่าไม้ตายเฉพาะครั้งแรกของด่าน/รอบ เพื่อไม่ให้ซ้ำบ่อย
                </div>
              </button>
            </div>
          </div>

          {/* 3. Battle Combat SFX Volume */}
          <VolumeSliderRow
            id="vol-sfx"
            title="เสียงต่อสู้และเอฟเฟกต์ (Battle Combat SFX)"
            subtitle="เสียงโจมตีปกติ สกิล โดนดาเมจ บัฟ ชนะ/แพ้ รวมถึงโหมด Rider Chess"
            value={settings.sfxVolume}
            disabled={masterOff}
            accentClass="accent-cyan-400"
            badgeColor="bg-cyan-500/20 text-cyan-200 border-cyan-400/60"
            icon={<Swords className="w-4 h-4 text-cyan-300" />}
            onChangeValue={(v) => updateField({ sfxVolume: v })}
          />

          {/* 4. UI / Menu / Summon Volume */}
          <VolumeSliderRow
            id="vol-ui"
            title="เสียงเมนู กาชา และอัปเกรด (UI & Summon)"
            subtitle="เสียงกดปุ่ม สุ่มกาชา ปลดล็อก ตีบวก และแจ้งเตือนระบบ"
            value={settings.uiVolume}
            disabled={masterOff}
            accentClass="accent-amber-400"
            badgeColor="bg-amber-500/20 text-amber-200 border-amber-400/60"
            icon={<Sparkles className="w-4 h-4 text-amber-300" />}
            onChangeValue={(v) => updateField({ uiVolume: v })}
          />
        </div>

        {/* Footer */}
        <div className="compact-modal-footer px-4 py-3 bg-[#0E101D] border-t-2 border-[#090A0F] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const reset = { ...DEFAULT_SOUND_SETTINGS };
              soundFx.applySettings(reset);
              onChange(reset);
              soundFx.sparkle();
            }}
            className="compact-modal-btn min-h-[38px] px-3 py-1.5 bg-[#1D243B] hover:bg-[#27314F] text-slate-200 text-xs font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            <span>รีเซ็ตค่าเริ่มต้น</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="compact-modal-btn min-h-[38px] px-5 py-1.5 bg-gradient-to-r from-[#D9B675] to-[#F3CF86] hover:brightness-105 text-[#090A0F] text-xs font-bold pixel-btn cursor-pointer"
          >
            ตกลง · บันทึกอัตโนมัติ
          </button>
        </div>
      </div>
    </div>
  );
};

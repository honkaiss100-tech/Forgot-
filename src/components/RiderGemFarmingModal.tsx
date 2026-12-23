import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Power,
  RefreshCw,
  Repeat,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTER_MAP, STAGES } from '../data/characters';
import { CharacterDefinition, PatrolOfflineReport, PlayerSaveState } from '../types/game';
import {
  CAPSULE_EXCHANGE_AMOUNT,
  CAPSULE_EXCHANGE_DAILY_LIMIT,
  CAPSULE_EXCHANGE_GEM_COST,
  getCapsuleRegenRemainingSec,
  getCurrentRunRemainingSec,
  getPatrolStage,
  getPatrolStageRewards,
  getTeamEraSyncInfo,
  ITEM_ICON_CAPSULE,
  ITEM_ICON_GEM,
  ITEM_ICON_GEM_CLUSTER,
  normalizePatrolState,
  PATROL_RUN_SECONDS,
} from '../utils/patrolFarming';
import { getCommanderLevel } from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';
import { PixelSprite } from './PixelSprite';

interface RiderGemFarmingModalProps {
  open: boolean;
  save: PlayerSaveState;
  nowTs: number;
  onClose: () => void;
  onSelectStage: (stageId: string) => void;
  onTogglePatrol: () => void;
  onExchangeCapsules: () => void;
  onRunSinglePatrol: () => PatrolOfflineReport | null;
  onDismissOfflineReport: () => void;
}

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}ชม. ${m}น.`;
  if (m > 0) return `${m}:${String(sec).padStart(2, '0')}`;
  return `0:${String(sec).padStart(2, '0')}`;
}

export const RiderGemFarmingModal: React.FC<RiderGemFarmingModalProps> = ({
  open,
  save,
  nowTs,
  onClose,
  onSelectStage,
  onTogglePatrol,
  onExchangeCapsules,
  onRunSinglePatrol,
  onDismissOfflineReport,
}) => {
  const [lastRunToast, setLastRunToast] = useState<PatrolOfflineReport | null>(null);
  const [exchangeFeedback, setExchangeFeedback] = useState<string | null>(null);
  const [modalNowTs, setModalNowTs] = useState<number>(() => nowTs);

  useEffect(() => {
    if (!open) return;
    setModalNowTs(Date.now());
    const id = window.setInterval(() => {
      setModalNowTs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  const effectiveNowTs = open ? Math.max(nowTs, modalNowTs) : nowTs;

  const commanderLevel = getCommanderLevel(save);
  const patrol = useMemo(
    () => normalizePatrolState(save.patrol, commanderLevel, effectiveNowTs),
    [save.patrol, commanderLevel, effectiveNowTs]
  );

  const activeTeamChars = useMemo(
    () =>
      save.teamIds
        .map((id) => (id ? CHARACTER_MAP[id] : null))
        .filter((c): c is CharacterDefinition => Boolean(c && save.heroes[c.id]?.unlocked)),
    [save.teamIds, save.heroes]
  );

  const selectedStage = getPatrolStage(patrol.selectedStageId);
  const rewards = useMemo(
    () => getPatrolStageRewards(selectedStage.id, save.teamIds),
    [selectedStage.id, save.teamIds]
  );
  const synergy = useMemo(() => getTeamEraSyncInfo(save.teamIds), [save.teamIds]);

  const regenSec = getCapsuleRegenRemainingSec(patrol, effectiveNowTs);
  const runRemSec = getCurrentRunRemainingSec(patrol, effectiveNowTs);
  const runProgressPct = patrol.isPatrolling
    ? Math.min(100, Math.round(((PATROL_RUN_SECONDS - runRemSec) / PATROL_RUN_SECONDS) * 100))
    : 0;

  const remainingExchanges = Math.max(0, CAPSULE_EXCHANGE_DAILY_LIMIT - patrol.capsuleExchangesToday);
  const canExchange = save.gems >= CAPSULE_EXCHANGE_GEM_COST && remainingExchanges > 0;
  const canStartPatrol = activeTeamChars.length > 0 && patrol.energyCapsules > 0;

  if (!open) return null;

  const handleExchangeClick = () => {
    if (!canExchange) {
      soundFx.tap();
      setExchangeFeedback(
        remainingExchanges <= 0
          ? 'แลกครบโควตารายวันแล้ว (พรุ่งนี้รีเซ็ต)'
          : `Gem ไม่พอ (ต้องใช้ ${CAPSULE_EXCHANGE_GEM_COST} Gem)`
      );
      window.setTimeout(() => setExchangeFeedback(null), 2600);
      return;
    }
    soundFx.sparkle();
    onExchangeCapsules();
    setExchangeFeedback(`แลกสำเร็จ! +${CAPSULE_EXCHANGE_AMOUNT} แคปซูลพลังงาน`);
    window.setTimeout(() => setExchangeFeedback(null), 2600);
  };

  const handleSingleRun = () => {
    if (!canStartPatrol) return;
    soundFx.sparkle();
    const res = onRunSinglePatrol();
    if (res) {
      setLastRunToast(res);
      window.setTimeout(() => setLastRunToast((prev) => (prev === res ? null : prev)), 3800);
    }
  };

  const offlineReport = patrol.pendingOfflineReport;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="ฟาร์มเจมไรเดอร์ (Rider Gem Farming)"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl max-h-[calc(100dvh-1rem)] bg-gradient-to-b from-[#0E1E30] via-[#0B1626] to-[#08101C] border-2 border-[#D4AF5A] shadow-[0_0_45px_rgba(34,211,238,0.22),0_24px_60px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden rounded-sm"
      >
        {/* Top Metallic Ribbon Header */}
        <div className="relative px-3 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-[#0B1D31] via-[#133252] to-[#0B1D31] border-b-2 border-[#D4AF5A]/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={ITEM_ICON_CAPSULE}
              alt="Energy Capsule"
              className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 drop-shadow-[0_0_6px_rgba(52,211,153,0.65)]"
            />
            <div className="bg-gradient-to-r from-[#0F2C47] to-[#174166] border border-[#E6C87A] px-2.5 sm:px-4 py-0.5 sm:py-1 shadow-inner min-w-0">
              <h2 className="text-sm sm:text-lg font-black tracking-wide text-[#FDE68A] truncate drop-shadow">
                ฟาร์มเจมไรเดอร์ (Rider Gem Farming)
              </h2>
            </div>
            <img
              src={ITEM_ICON_GEM}
              alt="Rider Gem"
              className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 drop-shadow-[0_0_6px_rgba(56,189,248,0.7)]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Live Counters */}
            <div className="hidden sm:flex items-center gap-1.5 bg-[#07111D] border border-emerald-400/50 px-2 py-1 text-[11px] font-mono tabular-nums text-emerald-200">
              <img src={ITEM_ICON_CAPSULE} alt="" className="w-4 h-4 object-contain" />
              <span className="font-bold">{patrol.energyCapsules}</span>
              <span className="text-slate-400">/{patrol.maxEnergyCapsules}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 bg-[#07111D] border border-sky-400/50 px-2 py-1 text-[11px] font-mono tabular-nums text-sky-200">
              <img src={ITEM_ICON_GEM} alt="" className="w-4 h-4 object-contain" />
              <span className="font-bold">{save.gems.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onClose();
              }}
              aria-label="ปิดหน้าต่าง"
              className="w-8 h-8 bg-[#12263F] hover:bg-[#1E3B5F] border border-[#D4AF5A]/70 text-[#FDE68A] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
          {/* LEFT: 4-Step Infinite Farming Loop Diagram */}
          <div className="lg:col-span-5 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.14),rgba(7,18,32,0.96))] border border-cyan-400/50 p-3 flex flex-col justify-between gap-2.5">
            <div className="grid grid-cols-2 gap-2.5 relative">
              {/* Step 1: Repeat Patrol */}
              <div className="bg-[#09182A]/95 border border-emerald-400/55 p-2 flex flex-col items-center text-center relative">
                <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
                  <img
                    src={ITEM_ICON_CAPSULE}
                    alt="Rider Energy Capsule"
                    className={`w-13 h-13 sm:w-15 sm:h-15 object-contain drop-shadow-[0_0_10px_rgba(52,211,153,0.6)] ${
                      patrol.isPatrolling ? 'animate-pulse' : ''
                    }`}
                  />
                </div>
                <div className="text-[11px] sm:text-xs font-bold text-white leading-tight">ลาดตระเวนซ้ำ</div>
                <div className="text-[9.5px] sm:text-[10px] text-emerald-300 font-mono">
                  (ใช้แคปซูลพลังงาน)
                </div>
                <div className="mt-1 text-[10px] font-mono tabular-nums text-emerald-200 bg-emerald-950/60 border border-emerald-500/40 px-1.5 py-0.5 w-full">
                  {patrol.energyCapsules}/{patrol.maxEnergyCapsules}
                  {regenSec > 0 ? ` · +1 (${formatClock(regenSec)})` : ' · เต็ม'}
                </div>
                <ArrowRight className="w-4 h-4 text-cyan-300 absolute -right-3 top-1/2 -translate-y-1/2 z-10 hidden sm:block drop-shadow" />
              </div>

              {/* Step 2: Sync 100% */}
              <div className="bg-[#09182A]/95 border border-amber-400/55 p-2 flex flex-col items-center text-center relative">
                <div className="w-full h-14 sm:h-16 flex items-center justify-center -space-x-2 overflow-hidden">
                  {activeTeamChars.length > 0 ? (
                    activeTeamChars.slice(0, 3).map((char) => (
                      <div key={char.id} className="shrink-0">
                        <PixelSprite
                          character={char}
                          mode="BATTLE"
                          anim={patrol.isPatrolling ? 'RUN' : 'IDLE'}
                          size={44}
                        />
                      </div>
                    ))
                  ) : (
                    <span className="text-[10px] text-amber-300 font-mono">ยังไม่มีทีม</span>
                  )}
                </div>
                <div className="text-[11px] sm:text-xs font-black text-cyan-200 tracking-wide">
                  SYNC {Math.floor(patrol.syncPct)}%
                </div>
                <div className="w-full h-2 bg-[#050C16] border border-cyan-400/40 overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 transition-all duration-300"
                    style={{ width: `${Math.min(100, patrol.syncPct)}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-300 mt-1 leading-tight">
                  สะสมความชำนาญครบ 100%
                </div>
                <ArrowDown className="w-4 h-4 text-cyan-300 absolute -bottom-3 left-1/2 -translate-x-1/2 z-10 hidden sm:block drop-shadow" />
              </div>

              {/* Center Spinning Loop Emblem */}
              <div className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#091C30] border-2 border-[#E6C87A] items-center justify-center z-20 shadow-[0_0_12px_rgba(34,211,238,0.6)] pointer-events-none">
                <RefreshCw
                  className={`w-4 h-4 text-cyan-300 ${patrol.isPatrolling ? 'animate-spin' : ''}`}
                  style={{ animationDuration: '4s' }}
                />
              </div>

              {/* Step 4: Exchange Gems -> Capsules */}
              <div className="bg-[#09182A]/95 border border-cyan-400/55 p-2 flex flex-col items-center text-center relative">
                <ArrowUp className="w-4 h-4 text-emerald-300 absolute -top-3 left-1/2 -translate-x-1/2 z-10 hidden sm:block drop-shadow" />
                <div className="flex items-center justify-center gap-1 h-14 sm:h-16">
                  <img
                    src={ITEM_ICON_GEM}
                    alt="Rider Gem"
                    className="w-9 h-9 object-contain drop-shadow-[0_0_6px_rgba(56,189,248,0.6)]"
                  />
                  <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
                  <img
                    src={ITEM_ICON_CAPSULE}
                    alt="Rider Energy Capsule"
                    className="w-10 h-10 object-contain drop-shadow-[0_0_6px_rgba(52,211,153,0.6)]"
                  />
                </div>
                <div className="text-[11px] sm:text-xs font-bold text-white leading-tight">
                  แลกแคปซูลพลังงาน
                </div>
                <button
                  type="button"
                  onClick={handleExchangeClick}
                  className={`mt-1 w-full px-1.5 py-1 text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                    canExchange
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border-emerald-300'
                      : 'bg-[#122236] text-slate-400 border-white/15 cursor-not-allowed'
                  }`}
                >
                  {CAPSULE_EXCHANGE_GEM_COST} Gem → +{CAPSULE_EXCHANGE_AMOUNT}
                </button>
                <div className="text-[9px] font-mono text-slate-400 mt-0.5">
                  เหลือ {remainingExchanges}/{CAPSULE_EXCHANGE_DAILY_LIMIT} ครั้ง/วัน
                </div>
              </div>

              {/* Step 3: Earn Rider Gems */}
              <div className="bg-[#09182A]/95 border border-sky-400/55 p-2 flex flex-col items-center text-center relative">
                <ArrowLeft className="w-4 h-4 text-sky-300 absolute -left-3 top-1/2 -translate-y-1/2 z-10 hidden sm:block drop-shadow" />
                <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
                  <img
                    src={ITEM_ICON_GEM_CLUSTER}
                    alt="Rider Gems"
                    className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-[0_0_12px_rgba(56,189,248,0.75)]"
                  />
                </div>
                <div className="text-[11px] sm:text-xs font-bold text-white leading-tight">ได้รับ Gem</div>
                <div className="text-[9.5px] sm:text-[10px] text-sky-300 font-mono">(Rider Gems)</div>
                <div className="mt-1 text-[10px] font-mono tabular-nums text-sky-200 bg-sky-950/60 border border-sky-500/40 px-1.5 py-0.5 w-full font-bold">
                  +{rewards.gemsPerSync100} / Sync 100%
                </div>
              </div>
            </div>

            {exchangeFeedback && (
              <div className="bg-emerald-950/90 border border-emerald-400 px-2.5 py-1.5 text-[11px] font-mono text-emerald-200 text-center">
                {exchangeFeedback}
              </div>
            )}

            {/* Offline Farming Support Footer */}
            <div className="bg-[#06111E] border border-cyan-400/45 px-3 py-2 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-cyan-950 border border-cyan-400/60 flex items-center justify-center shrink-0">
                <Power className={`w-3.5 h-3.5 ${patrol.isPatrolling ? 'text-emerald-300 animate-pulse' : 'text-slate-400'}`} />
              </div>
              <div className="text-[10px] sm:text-[11px] leading-tight min-w-0">
                <div className="font-bold text-cyan-100">ระบบต่อสู้ซ้ำจะดำเนินต่อ แม้ปิดเกม</div>
                <div className="text-[9.5px] font-mono text-cyan-300/80">
                  Offline Farming Supported · สะสมสูงสุด 8 ชั่วโมง
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Preview, Explanation, Synergy & Controls */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            {/* Offline Report Banner (if player returned with offline farming rewards) */}
            {offlineReport && (
              <div className="bg-gradient-to-r from-emerald-950/95 via-[#0E2F3A] to-sky-950/95 border-2 border-emerald-400 p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg">
                <div className="space-y-0.5 text-[11px]">
                  <div className="font-bold text-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>สรุปผลลาดตระเวนออฟไลน์ ({offlineReport.runs} รอบ · {formatClock(offlineReport.elapsedSec)})</span>
                  </div>
                  <div className="font-mono text-[10px] text-slate-200 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                    <span className="text-sky-300 font-bold">+{offlineReport.gemsGained} Gem</span>
                    <span className="text-amber-300">+{offlineReport.goldGained.toLocaleString()} G</span>
                    <span className="text-violet-300">+{offlineReport.expGained.toLocaleString()} Hero EXP</span>
                    <span className="text-cyan-200">+{offlineReport.tbExpGained} Rank EXP</span>
                    {(offlineReport.coreCrystalGained > 0 || offlineReport.gearAlloyGained > 0) && (
                      <span className="text-emerald-300">
                        วัสดุ +{offlineReport.coreCrystalGained} Core / +{offlineReport.skillModuleGained} Skill / +{offlineReport.gearAlloyGained} Alloy
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onDismissOfflineReport();
                  }}
                  className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-[#041418] text-[10px] font-mono font-bold cursor-pointer"
                >
                  รับทราบ
                </button>
              </div>
            )}

            {/* Instant Run Toast */}
            {lastRunToast && !offlineReport && (
              <div className="bg-[#0E263B] border border-cyan-400 px-3 py-1.5 text-[11px] font-mono text-cyan-100 flex flex-wrap items-center justify-between gap-2">
                <span>
                  ลาดตระเวน {selectedStage.id} เสร็จสิ้น!{' '}
                  <strong className="text-amber-300">+{lastRunToast.goldGained} G</strong> ·{' '}
                  <strong className="text-violet-300">+{lastRunToast.expGained} EXP</strong> ·{' '}
                  <strong className="text-cyan-200">+{lastRunToast.tbExpGained} TB</strong>
                  {lastRunToast.gemsGained > 0 && (
                    <strong className="text-sky-300 ml-1">· SYNC 100%! +{lastRunToast.gemsGained} Gem</strong>
                  )}
                </span>
              </div>
            )}

            {/* Stage Patrol Live Banner */}
            <div
              className="relative border-2 border-[#D4AF5A]/75 overflow-hidden p-3 min-h-[118px] flex flex-col justify-between"
              style={{
                background: selectedStage.backgroundImage
                  ? `linear-gradient(to right, rgba(6,16,30,0.88), rgba(6,16,30,0.62), rgba(6,16,30,0.88)), url(${selectedStage.backgroundImage}) center/cover`
                  : 'linear-gradient(135deg, #132840, #0A1525)',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span className="bg-[#071322]/90 border border-cyan-400/50 px-2 py-0.5 text-cyan-200 font-bold">
                  {selectedStage.id} · {selectedStage.name}
                </span>
                <span
                  className={`px-2 py-0.5 font-bold border ${
                    patrol.isPatrolling
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                      : 'bg-[#071322]/90 border-white/20 text-slate-300'
                  }`}
                >
                  {patrol.isPatrolling ? `กำลังลาดตระเวน · เหลือ ${runRemSec}s` : 'พร้อมเริ่มลาดตระเวน'}
                </span>
              </div>

              <div className="flex items-end justify-between gap-3 py-1">
                <div className="flex items-end -space-x-1">
                  {activeTeamChars.map((c) => (
                    <PixelSprite
                      key={c.id}
                      character={c}
                      mode="BATTLE"
                      anim={patrol.isPatrolling ? 'ATTACK' : 'IDLE'}
                      size={50}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5 bg-[#071322]/85 border border-sky-400/50 px-2 py-1 text-[10px] font-mono">
                  <img src={ITEM_ICON_GEM_CLUSTER} alt="" className="w-7 h-7 object-contain" />
                  <div className="leading-tight">
                    <div className="text-sky-300 font-bold">+{rewards.syncGainPerRun}% Sync/รอบ</div>
                    <div className="text-amber-200">+{rewards.gemsPerSync100} Gem @ 100%</div>
                  </div>
                </div>
              </div>

              {/* Current Cycle Progress Bar */}
              <div className="w-full h-1.5 bg-black/70 border border-white/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-cyan-300 transition-all duration-500"
                  style={{ width: `${runProgressPct}%` }}
                />
              </div>
            </div>

            {/* Thai Explanation Panel (from mockup) */}
            <div className="bg-[#EEF4F9] text-[#172638] border border-[#94B3CE] p-3 text-[11px] sm:text-xs leading-relaxed space-y-1.5 shadow-inner">
              <p className="font-semibold">
                ใน Rider Battle สามารถรับ <strong>Rider Gems</strong> ได้จากการลาดตระเวน! เพียงใช้ทีมไรเดอร์ที่คุณชอบ
                ออกลาดตระเวนจนสะสมค่า <strong>Sync Rate ครบ 100%</strong> โดยไม่ต้องเปลี่ยนตัวละครหรือเลเวลตัวละคร
                และนำ Gems ที่ได้มาแลกซื้อ <strong>แคปซูลพลังงาน</strong> เพื่อฟาร์มต่อได้อย่างต่อเนื่อง
              </p>
              <p className="text-[#27405C]">
                ระบบ <strong>[ต่อสู้ซ้ำ]</strong> ทำงานแบบออฟไลน์ แม้ปิดเกมก็ฟาร์มได้! พร้อมรับ Rider EXP, Rank EXP,
                Gold และวัตถุดิบอัปเกรดไรเดอร์
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-1 text-[10px] font-mono text-[#1E3A5F] border-t border-[#CBD9E6]">
                <span>ต่อรอบ: +{rewards.goldPerRun} G</span>
                <span>+{rewards.heroExpPerRun} Rider EXP</span>
                <span>+{rewards.tbExpPerRun} Rank EXP</span>
                <span>ฟาร์มแล้ว: {patrol.totalPatrolRuns} รอบ ({patrol.totalGemsFarmed.toLocaleString()} Gem)</span>
              </div>
            </div>

            {/* Red Era Synergy Banner */}
            <div className="bg-gradient-to-r from-[#8F242B] via-[#A92D36] to-[#8F242B] border border-rose-300/70 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <AlertCircle className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span>จะได้รับโบนัส Sync Rate เพิ่มขึ้นเมื่อใช้ไรเดอร์ยุคเดียวกัน</span>
              </span>
              <span className="font-mono text-[10px] bg-black/35 border border-white/25 px-2 py-0.5 text-amber-200">
                {synergy.badgeText}
              </span>
            </div>

            {/* Stage Selector + Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
              <select
                value={patrol.selectedStageId}
                onChange={(e) => {
                  soundFx.tap();
                  onSelectStage(e.target.value);
                }}
                className="flex-1 min-w-0 min-h-[42px] bg-[#0B1726] border-2 border-[#3C5878] focus:border-[#D4AF5A] px-3 text-xs font-bold text-slate-100 outline-none cursor-pointer truncate"
              >
                {STAGES.map((st, idx) => {
                  const isCleared = save.clearedStages.includes(st.id);
                  const isLast = idx === STAGES.length - 1;
                  return (
                    <option key={st.id} value={st.id}>
                      {st.id} · {st.name} {isCleared ? '(ผ่านแล้ว)' : isLast ? '(สูงสุด)' : ''}
                    </option>
                  );
                })}
              </select>

              <button
                type="button"
                disabled={!canStartPatrol}
                onClick={handleSingleRun}
                title="ใช้ 1 แคปซูลพลังงาน เพื่อลาดตระเวนทันที 1 รอบ"
                className="min-h-[42px] px-3 bg-[#12334D] hover:bg-[#194568] disabled:opacity-40 disabled:cursor-not-allowed border-2 border-cyan-400/70 text-cyan-100 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-300" />
                <span>ด่วน 1 รอบ</span>
              </button>

              <button
                type="button"
                disabled={!patrol.isPatrolling && !canStartPatrol}
                onClick={() => {
                  soundFx.sparkle();
                  onTogglePatrol();
                }}
                className={`min-h-[42px] px-4 border-2 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                  patrol.isPatrolling
                    ? 'bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 border-rose-200 text-white'
                    : 'bg-gradient-to-b from-[#F5D680] to-[#C89B3C] hover:from-[#FDE68A] hover:to-[#D9AE52] disabled:opacity-40 disabled:cursor-not-allowed border-[#FFF2BE] text-[#1C1404]'
                }`}
              >
                {patrol.isPatrolling ? (
                  <>
                    <Pause className="w-4 h-4 shrink-0" />
                    <span>หยุดลาดตระเวน</span>
                  </>
                ) : (
                  <>
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>เริ่มลาดตระเวน</span>
                  </>
                )}
              </button>
            </div>

            {activeTeamChars.length === 0 && (
              <div className="text-[11px] font-mono text-amber-300 bg-amber-950/60 border border-amber-400/50 px-3 py-1.5 text-center">
                กรุณาจัดทีมอย่างน้อย 1 ตัวในหน้า TEAM ก่อนเริ่มการลาดตระเวน
              </div>
            )}
            {activeTeamChars.length > 0 && patrol.energyCapsules <= 0 && (
              <div className="text-[11px] font-mono text-rose-200 bg-rose-950/60 border border-rose-400/50 px-3 py-1.5 text-center inline-flex items-center justify-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>แคปซูลพลังงานหมด — กดแลกจาก Gem ด้านซ้าย หรือรอฟื้นฟู {formatClock(regenSec)}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-0.5">
              <span className="inline-flex items-center gap-1">
                <Repeat className="w-3 h-3 text-cyan-400" />
                รอบละ {PATROL_RUN_SECONDS} วินาที · ใช้ 1 แคปซูล/รอบ
              </span>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-sky-400" />
                Sync สำเร็จแล้ว {patrol.syncCompletions} ครั้ง
              </span>
              <span className="hidden sm:inline-flex items-center gap-1">
                <Play className="w-3 h-3 text-emerald-400" />
                ใช้ไป {patrol.totalCapsulesUsed} แคปซูล
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

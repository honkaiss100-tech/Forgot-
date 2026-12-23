import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gift,
  Sparkles,
  X,
} from 'lucide-react';
import { MISSION_MILESTONES, getMissionsByCadence } from '../data/missionsData';
import { GameModeId, MissionCadence, MissionReward, PlayerSaveState } from '../types/game';
import {
  applyMissionReward,
  getClaimableCountForCadence,
  getEarnedPointsForCadence,
  getProgressMapForCadence,
  getResetCountdownText,
  normalizeMissionsState,
} from '../utils/missionsLogic';
import { soundFx } from '../utils/soundFx';
import { ItemAmount } from './ItemIcon';

interface MissionsModalProps {
  open: boolean;
  save: PlayerSaveState;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onClose: () => void;
  onNavigate?: (target: GameModeId | 'SUMMON' | 'HEROES' | 'INVENTORY' | 'BATTLE') => void;
}

const CADENCE_TABS: Array<{
  id: MissionCadence;
  label: string;
  thLabel: string;
}> = [
  { id: 'DAILY', label: 'Daily', thLabel: 'รายวัน' },
  { id: 'WEEKLY', label: 'Weekly', thLabel: 'รายสัปดาห์' },
  { id: 'MONTHLY', label: 'Monthly', thLabel: 'รายเดือน' },
];

function renderRewardRow(r: MissionReward) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono">
      {r.gems ? <ItemAmount id="gem" amount={r.gems} prefix="+" size={15} /> : null}
      {r.gold ? <ItemAmount id="gold" amount={r.gold} prefix="+" size={15} /> : null}
      {r.exp ? <ItemAmount id="exp" amount={r.exp} prefix="+" size={15} /> : null}
      {r.commanderExp ? <ItemAmount id="commanderExp" amount={r.commanderExp} prefix="+" size={15} /> : null}
      {r.coreCrystal ? <ItemAmount id="coreCrystal" amount={r.coreCrystal} prefix="+" size={15} /> : null}
      {r.skillModule ? <ItemAmount id="skillModule" amount={r.skillModule} prefix="+" size={15} /> : null}
      {r.gearAlloy ? <ItemAmount id="gearAlloy" amount={r.gearAlloy} prefix="+" size={15} /> : null}
      {r.formCatalyst ? <ItemAmount id="formCatalyst" amount={r.formCatalyst} prefix="+" size={15} /> : null}
      {r.towerMedals ? <ItemAmount id="towerMedal" amount={r.towerMedals} prefix="+" size={15} /> : null}
      {r.dimensionCoins ? <ItemAmount id="dimensionCoin" amount={r.dimensionCoins} prefix="+" size={15} /> : null}
      {r.raidCoins ? <ItemAmount id="raidCoin" amount={r.raidCoins} prefix="+" size={15} /> : null}
      {r.arenaPoints ? <ItemAmount id="arenaPoint" amount={r.arenaPoints} prefix="+" size={15} /> : null}
      {r.relicRemains ? <span className="text-amber-200 font-bold">+{r.relicRemains} Scrap</span> : null}
      {r.selfModelingResin ? <span className="text-fuchsia-300 font-bold">+{r.selfModelingResin} Driver Core</span> : null}
    </div>
  );
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  open,
  save,
  onUpdateSave,
  onClose,
  onNavigate,
}) => {
  const [tab, setTab] = useState<MissionCadence>('DAILY');
  const [nowDate, setNowDate] = useState(() => new Date());
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNowDate(new Date());
    const t = window.setInterval(() => setNowDate(new Date()), 30000);
    return () => window.clearInterval(t);
  }, [open]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const missionsState = useMemo(
    () => normalizeMissionsState(save.missions, nowDate),
    [save.missions, nowDate]
  );

  const tabMissions = useMemo(() => getMissionsByCadence(tab), [tab]);
  const tabMilestones = MISSION_MILESTONES[tab];
  const progressMap = getProgressMapForCadence(missionsState, tab);
  const claimedMissionSet = new Set(missionsState.claimedMissionIds[tab] || []);
  const claimedMilestoneSet = new Set(missionsState.claimedMilestoneIds[tab] || []);
  const earnedPoints = getEarnedPointsForCadence(missionsState, tab);
  const maxPoints = tabMilestones[tabMilestones.length - 1]?.pointsRequired || 100;

  const readyMissionsCount = tabMissions.filter(
    (m) => !claimedMissionSet.has(m.id) && (progressMap[m.metric] || 0) >= m.target
  ).length;
  const readyMilestonesCount = tabMilestones.filter(
    (ms) => !claimedMilestoneSet.has(ms.id) && earnedPoints >= ms.pointsRequired
  ).length;
  const hasAnyClaimable = readyMissionsCount + readyMilestonesCount > 0;

  if (!open) return null;

  const handleClaimMission = (missionId: string) => {
    const def = tabMissions.find((m) => m.id === missionId);
    if (!def) return;
    soundFx.buff();
    onUpdateSave((prev) => {
      const cur = normalizeMissionsState(prev.missions);
      const prog = getProgressMapForCadence(cur, tab);
      if (cur.claimedMissionIds[tab].includes(missionId)) return prev;
      if ((prog[def.metric] || 0) < def.target) return prev;
      const rewarded = applyMissionReward(prev, def.rewards);
      return {
        ...rewarded,
        missions: {
          ...cur,
          claimedMissionIds: {
            ...cur.claimedMissionIds,
            [tab]: [...cur.claimedMissionIds[tab], missionId],
          },
        },
      };
    });
    showNotice(`รับรางวัลภารกิจ "${def.title}" สำเร็จ! (+${def.points} แต้ม)`);
  };

  const handleClaimMilestone = (milestoneId: string) => {
    const ms = tabMilestones.find((x) => x.id === milestoneId);
    if (!ms) return;
    soundFx.victory();
    onUpdateSave((prev) => {
      const cur = normalizeMissionsState(prev.missions);
      if (cur.claimedMilestoneIds[tab].includes(milestoneId)) return prev;
      const pts = getEarnedPointsForCadence(cur, tab);
      if (pts < ms.pointsRequired) return prev;
      const rewarded = applyMissionReward(prev, ms.rewards);
      return {
        ...rewarded,
        missions: {
          ...cur,
          claimedMilestoneIds: {
            ...cur.claimedMilestoneIds,
            [tab]: [...cur.claimedMilestoneIds[tab], milestoneId],
          },
        },
      };
    });
    showNotice(`เปิดหีบสะสมแต้ม ${ms.label} (${tab}) สำเร็จ!`);
  };

  const handleClaimAllInTab = () => {
    if (!hasAnyClaimable) return;
    soundFx.victory();
    let countClaimed = 0;
    onUpdateSave((prev) => {
      let next = prev;
      const cur = normalizeMissionsState(prev.missions);
      const prog = getProgressMapForCadence(cur, tab);
      const nextClaimedM = new Set(cur.claimedMissionIds[tab]);

      for (const def of tabMissions) {
        if (!nextClaimedM.has(def.id) && (prog[def.metric] || 0) >= def.target) {
          next = applyMissionReward(next, def.rewards);
          nextClaimedM.add(def.id);
          countClaimed += 1;
        }
      }

      const midState = {
        ...cur,
        claimedMissionIds: {
          ...cur.claimedMissionIds,
          [tab]: Array.from(nextClaimedM),
        },
      };
      const nextPts = getEarnedPointsForCadence(midState, tab);
      const nextClaimedMs = new Set(cur.claimedMilestoneIds[tab]);

      for (const ms of tabMilestones) {
        if (!nextClaimedMs.has(ms.id) && nextPts >= ms.pointsRequired) {
          next = applyMissionReward(next, ms.rewards);
          nextClaimedMs.add(ms.id);
          countClaimed += 1;
        }
      }

      return {
        ...next,
        missions: {
          ...midState,
          claimedMilestoneIds: {
            ...cur.claimedMilestoneIds,
            [tab]: Array.from(nextClaimedMs),
          },
        },
      };
    });
    showNotice(`รับรางวัลทั้งหมดในแท็บ ${tab} สำเร็จ (${countClaimed} รายการ)!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/78 backdrop-blur-xs flex items-center justify-center p-1.5 sm:p-4 pl-safe pr-safe">
      <div className="missions-modal-shell w-full max-w-3xl max-h-[94dvh] flex flex-col bg-[#101424] pixel-frame-gold overflow-hidden">
        {/* Header */}
        <div className="compact-modal-header px-3 sm:px-4 py-2 sm:py-3 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ClipboardCheck className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2
                className="text-xs sm:text-base font-bold text-amber-300 tracking-wide truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                MISSIONS · ภารกิจรายวัน / สัปดาห์ / เดือน
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {hasAnyClaimable && (
              <button
                type="button"
                onClick={handleClaimAllInTab}
                className="compact-modal-btn min-h-[30px] sm:min-h-[34px] px-2.5 sm:px-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-[#06140F] text-[11px] sm:text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>รับทั้งหมด</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onClose();
              }}
              className="compact-modal-btn min-h-[30px] sm:min-h-[34px] px-2.5 sm:px-3 bg-rose-700 hover:bg-rose-600 text-white text-[11px] sm:text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>ปิด</span>
            </button>
          </div>
        </div>

        {/* Cadence Tabs + Countdown */}
        <div className="missions-tabs-bar px-3 sm:px-3.5 py-1.5 sm:py-2.5 bg-[#0B0E1A] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            {CADENCE_TABS.map((t) => {
              const active = tab === t.id;
              const cnt = getClaimableCountForCadence(save, t.id, nowDate);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setTab(t.id);
                  }}
                  className={`relative min-h-[36px] px-3.5 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D9B675] text-[#090B14]'
                      : 'bg-[#161B30] text-slate-300 hover:bg-[#1F2745] hover:text-white'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{t.thLabel}</span>
                  {cnt > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold inline-flex items-center justify-center border border-black">
                      {cnt}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-cyan-300">
            <Clock className="w-3.5 h-3.5" />
            <span>{getResetCountdownText(tab, nowDate)}</span>
          </div>
        </div>

        {/* Milestone Chest Progress Bar */}
        <div className="missions-milestone-bar px-3 sm:px-4 py-2 sm:py-3 bg-[#0E1325] border-b border-white/10 space-y-1.5 sm:space-y-2 shrink-0">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono">
            <span className="text-amber-300 font-bold">
              แต้มสะสม ({CADENCE_TABS.find((t) => t.id === tab)?.thLabel}): {earnedPoints} / {maxPoints}
            </span>
            <span className="missions-milestone-hint text-slate-400 text-[10.5px]">รับภารกิจเพื่อสะสมแต้มเปิดหีบ</span>
          </div>
          <div className="w-full h-2 sm:h-2.5 bg-black/60 border border-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-300 transition-all"
              style={{ width: `${Math.min(100, Math.round((earnedPoints / maxPoints) * 100))}%` }}
            />
          </div>
          <div className="missions-milestone-grid grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
            {tabMilestones.map((ms) => {
              const claimed = claimedMilestoneSet.has(ms.id);
              const ready = !claimed && earnedPoints >= ms.pointsRequired;
              return (
                <button
                  key={ms.id}
                  type="button"
                  disabled={!ready}
                  onClick={() => handleClaimMilestone(ms.id)}
                  className={`missions-milestone-card p-1.5 sm:p-2 border text-left transition-all flex flex-col gap-0.5 sm:gap-1 ${
                    claimed
                      ? 'bg-[#101826] border-emerald-500/35 opacity-75 cursor-default'
                      : ready
                        ? 'bg-gradient-to-br from-amber-500/30 to-yellow-600/20 border-amber-300 cursor-pointer shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                        : 'bg-[#101424] border-white/10 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] font-mono font-bold">
                    <span className={claimed ? 'text-emerald-300' : ready ? 'text-amber-200' : 'text-slate-300'}>
                      {ms.label}
                    </span>
                    {claimed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Gift className={`w-3.5 h-3.5 ${ready ? 'text-amber-300 animate-bounce' : 'text-slate-500'}`} />
                    )}
                  </div>
                  {renderRewardRow(ms.rewards)}
                </button>
              );
            })}
          </div>
        </div>

        {notice && (
          <div className="mx-4 mt-2.5 bg-emerald-950/90 border border-emerald-400/70 px-3 py-1.5 text-xs font-mono text-emerald-200 shrink-0">
            {notice}
          </div>
        )}

        {/* Mission List */}
        <div className="missions-list-body p-2.5 sm:p-4 space-y-2 sm:space-y-2.5 overflow-y-auto flex-1 min-h-0">
          {tabMissions.map((m) => {
            const curVal = Math.min(m.target, progressMap[m.metric] || 0);
            const pct = Math.min(100, Math.round((curVal / m.target) * 100));
            const claimed = claimedMissionSet.has(m.id);
            const ready = !claimed && curVal >= m.target;

            return (
              <div
                key={m.id}
                className={`missions-row-card p-2 sm:p-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 ${
                  claimed
                    ? 'bg-[#0B0F1A]/75 border-emerald-500/25 opacity-70'
                    : ready
                      ? 'bg-[#171E36] border-amber-400/70'
                      : 'bg-[#0B0E1A] border-white/10'
                }`}
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{m.title}</span>
                    <span className="px-1.5 py-0.5 bg-amber-950/80 border border-amber-400/40 text-[10px] font-mono text-amber-300">
                      +{m.points} แต้ม
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{m.description}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-black/60 border border-white/10 overflow-hidden max-w-[260px]">
                      <div
                        className={`h-full transition-all ${
                          claimed ? 'bg-emerald-500' : ready ? 'bg-amber-400' : 'bg-cyan-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                      {curVal}/{m.target}
                    </span>
                  </div>
                  {renderRewardRow(m.rewards)}
                </div>

                <div className="shrink-0">
                  {claimed ? (
                    <span className="min-h-[36px] px-3 bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 text-xs font-mono font-bold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      รับแล้ว
                    </span>
                  ) : ready ? (
                    <button
                      type="button"
                      onClick={() => handleClaimMission(m.id)}
                      className="min-h-[38px] px-4 bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-[#090B14] text-xs font-bold pixel-btn cursor-pointer"
                    >
                      รับรางวัล
                    </button>
                  ) : m.goToMode && onNavigate ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        onClose();
                        onNavigate(m.goToMode!);
                      }}
                      className="min-h-[36px] px-3 bg-[#1A223D] hover:bg-[#253057] border border-white/15 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>ไปทำ</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-xs font-mono text-slate-500">ยังไม่เสร็จ</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

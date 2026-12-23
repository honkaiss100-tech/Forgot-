import { MISSION_DEFINITIONS, MISSION_MILESTONES } from '../data/missionsData';
import {
  MissionCadence,
  MissionMetricKey,
  MissionReward,
  MissionsProgressState,
  PlayerSaveState,
} from '../types/game';

export function getDayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekKey(now = new Date()): string {
  // Monday-based local week key
  const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (dt.getDay() + 6) % 7; // Mon=0 .. Sun=6
  dt.setDate(dt.getDate() - day);
  return `W-${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function getMonthKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function createInitialMissionsState(now = new Date()): MissionsProgressState {
  return {
    dayKey: getDayKey(now),
    weekKey: getWeekKey(now),
    monthKey: getMonthKey(now),
    dailyProgress: {},
    weeklyProgress: {},
    monthlyProgress: {},
    claimedMissionIds: { DAILY: [], WEEKLY: [], MONTHLY: [] },
    claimedMilestoneIds: { DAILY: [], WEEKLY: [], MONTHLY: [] },
  };
}

export function normalizeMissionsState(
  raw: Partial<MissionsProgressState> | undefined | null,
  now = new Date()
): MissionsProgressState {
  const base = createInitialMissionsState(now);
  if (!raw || typeof raw !== 'object') return base;

  const curDay = getDayKey(now);
  const curWeek = getWeekKey(now);
  const curMonth = getMonthKey(now);

  const sameDay = raw.dayKey === curDay;
  const sameWeek = raw.weekKey === curWeek;
  const sameMonth = raw.monthKey === curMonth;

  return {
    dayKey: curDay,
    weekKey: curWeek,
    monthKey: curMonth,
    dailyProgress: sameDay && raw.dailyProgress ? { ...raw.dailyProgress } : {},
    weeklyProgress: sameWeek && raw.weeklyProgress ? { ...raw.weeklyProgress } : {},
    monthlyProgress: sameMonth && raw.monthlyProgress ? { ...raw.monthlyProgress } : {},
    claimedMissionIds: {
      DAILY: sameDay && Array.isArray(raw.claimedMissionIds?.DAILY) ? [...raw.claimedMissionIds.DAILY] : [],
      WEEKLY: sameWeek && Array.isArray(raw.claimedMissionIds?.WEEKLY) ? [...raw.claimedMissionIds.WEEKLY] : [],
      MONTHLY: sameMonth && Array.isArray(raw.claimedMissionIds?.MONTHLY) ? [...raw.claimedMissionIds.MONTHLY] : [],
    },
    claimedMilestoneIds: {
      DAILY: sameDay && Array.isArray(raw.claimedMilestoneIds?.DAILY) ? [...raw.claimedMilestoneIds.DAILY] : [],
      WEEKLY: sameWeek && Array.isArray(raw.claimedMilestoneIds?.WEEKLY) ? [...raw.claimedMilestoneIds.WEEKLY] : [],
      MONTHLY: sameMonth && Array.isArray(raw.claimedMilestoneIds?.MONTHLY) ? [...raw.claimedMilestoneIds.MONTHLY] : [],
    },
  };
}

export function incrementMissionProgress(
  save: PlayerSaveState,
  increments: Partial<Record<MissionMetricKey, number>>,
  now = new Date()
): MissionsProgressState {
  const cur = normalizeMissionsState(save.missions, now);
  const nextDaily = { ...cur.dailyProgress };
  const nextWeekly = { ...cur.weeklyProgress };
  const nextMonthly = { ...cur.monthlyProgress };

  (Object.entries(increments) as Array<[MissionMetricKey, number | undefined]>).forEach(([key, amt]) => {
    const val = Math.max(0, Math.floor(amt || 0));
    if (val <= 0) return;
    nextDaily[key] = (nextDaily[key] || 0) + val;
    nextWeekly[key] = (nextWeekly[key] || 0) + val;
    nextMonthly[key] = (nextMonthly[key] || 0) + val;
  });

  return {
    ...cur,
    dailyProgress: nextDaily,
    weeklyProgress: nextWeekly,
    monthlyProgress: nextMonthly,
  };
}

export function getProgressMapForCadence(
  state: MissionsProgressState,
  cadence: MissionCadence
): Partial<Record<MissionMetricKey, number>> {
  if (cadence === 'DAILY') return state.dailyProgress;
  if (cadence === 'WEEKLY') return state.weeklyProgress;
  return state.monthlyProgress;
}

export function getEarnedPointsForCadence(
  state: MissionsProgressState,
  cadence: MissionCadence
): number {
  const claimedSet = new Set(state.claimedMissionIds[cadence] || []);
  return MISSION_DEFINITIONS.filter((m) => m.cadence === cadence && claimedSet.has(m.id)).reduce(
    (sum, m) => sum + m.points,
    0
  );
}

export function getClaimableCountForCadence(
  save: PlayerSaveState,
  cadence: MissionCadence,
  now = new Date()
): number {
  const state = normalizeMissionsState(save.missions, now);
  const prog = getProgressMapForCadence(state, cadence);
  const claimedM = new Set(state.claimedMissionIds[cadence] || []);
  const claimedMs = new Set(state.claimedMilestoneIds[cadence] || []);

  const readyMissions = MISSION_DEFINITIONS.filter(
    (m) => m.cadence === cadence && !claimedM.has(m.id) && (prog[m.metric] || 0) >= m.target
  ).length;

  const pts = getEarnedPointsForCadence(state, cadence);
  const readyMilestones = MISSION_MILESTONES[cadence].filter(
    (ms) => !claimedMs.has(ms.id) && pts >= ms.pointsRequired
  ).length;

  return readyMissions + readyMilestones;
}

export function getTotalClaimableMissionsCount(save: PlayerSaveState, now = new Date()): number {
  return (
    getClaimableCountForCadence(save, 'DAILY', now) +
    getClaimableCountForCadence(save, 'WEEKLY', now) +
    getClaimableCountForCadence(save, 'MONTHLY', now)
  );
}

export function applyMissionReward(prev: PlayerSaveState, r: MissionReward): PlayerSaveState {
  return {
    ...prev,
    gold: prev.gold + (r.gold || 0),
    gems: prev.gems + (r.gems || 0),
    expPool: prev.expPool + (r.exp || 0),
    commanderExp: (prev.commanderExp ?? (prev.totalBattlesWon || 0) * 65) + (r.commanderExp || 0),
    towerMedals: (prev.towerMedals || 0) + (r.towerMedals || 0),
    dimensionCoins: (prev.dimensionCoins || 0) + (r.dimensionCoins || 0),
    raidCoins: (prev.raidCoins || 0) + (r.raidCoins || 0),
    arenaPoints: (prev.arenaPoints || 0) + (r.arenaPoints || 0),
    materials: {
      ...prev.materials,
      coreCrystal: prev.materials.coreCrystal + (r.coreCrystal || 0),
      skillModule: prev.materials.skillModule + (r.skillModule || 0),
      gearAlloy: prev.materials.gearAlloy + (r.gearAlloy || 0),
      relicRemains: (prev.materials.relicRemains || 0) + (r.relicRemains || 0),
      formCatalyst: (prev.materials.formCatalyst || 0) + (r.formCatalyst || 0),
      selfModelingResin: (prev.materials.selfModelingResin || 0) + (r.selfModelingResin || 0),
    },
  };
}

export function getResetCountdownText(cadence: MissionCadence, now = new Date()): string {
  let target: Date;
  if (cadence === 'DAILY') {
    target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  } else if (cadence === 'WEEKLY') {
    const day = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const daysUntilNextMon = 7 - day;
    target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilNextMon, 0, 0, 0);
  } else {
    target = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0);
  }

  const diffSec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);

  if (days > 0) return `รีเซ็ตใน ${days} วัน ${hours} ชม.`;
  return `รีเซ็ตใน ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} ชม.`;
}

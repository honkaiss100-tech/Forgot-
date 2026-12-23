import { CHARACTER_MAP, STAGES } from '../data/characters';
import {
  CharacterDefinition,
  PatrolFarmingState,
  PatrolOfflineReport,
  PlayerSaveState,
  StageDefinition,
} from '../types/game';

export const PATROL_RUN_SECONDS = 20; // 20s per repeat patrol run (live + offline)
export const CAPSULE_REGEN_SECONDS = 300; // +1 Rider Energy Capsule every 5 minutes
export const PATROL_MAX_OFFLINE_SECONDS = 60 * 60 * 8; // 8 hours offline farming cap
export const CAPSULE_EXCHANGE_GEM_COST = 80;
export const CAPSULE_EXCHANGE_AMOUNT = 20;
export const CAPSULE_EXCHANGE_DAILY_LIMIT = 10; // up to 200 capsules/day via Gem exchange

export const ITEM_ICON_CAPSULE = '/assets/items/rider_energy_capsule.png';
export const ITEM_ICON_GEM = '/assets/items/rider_gem.png';
export const ITEM_ICON_GEM_CLUSTER = '/assets/items/rider_gem_cluster.png';

export type RiderEra = 'HEISEI' | 'REIWA' | 'MYTH';

export function getRiderEra(char: CharacterDefinition): RiderEra {
  if (char.id.startsWith('PR-R')) return 'REIWA';
  if (char.id.startsWith('PR-M')) return 'MYTH';
  return 'HEISEI';
}

export function getEraLabel(era: RiderEra): string {
  if (era === 'REIWA') return 'REIWA';
  if (era === 'MYTH') return 'MY-TH';
  return 'HEISEI';
}

export interface TeamEraSyncInfo {
  dominantEra: RiderEra | null;
  matchCount: number;
  teamSize: number;
  bonusPct: number;
  syncMultiplier: number;
  badgeText: string;
}

export function getTeamEraSyncInfo(teamIds: (string | null)[]): TeamEraSyncInfo {
  const activeChars = teamIds
    .map((id) => (id ? CHARACTER_MAP[id] : null))
    .filter((c): c is CharacterDefinition => Boolean(c));

  if (activeChars.length === 0) {
    return {
      dominantEra: null,
      matchCount: 0,
      teamSize: 0,
      bonusPct: 0,
      syncMultiplier: 1,
      badgeText: 'ยังไม่ได้จัดทีม',
    };
  }

  const counts: Record<RiderEra, number> = { HEISEI: 0, REIWA: 0, MYTH: 0 };
  activeChars.forEach((c) => {
    counts[getRiderEra(c)] += 1;
  });

  let dominantEra: RiderEra = 'HEISEI';
  let maxCount = 0;
  (['HEISEI', 'REIWA', 'MYTH'] as RiderEra[]).forEach((era) => {
    if (counts[era] > maxCount) {
      maxCount = counts[era];
      dominantEra = era;
    }
  });

  let bonusPct = 0;
  if (maxCount >= 3) bonusPct = 40;
  else if (maxCount === 2) bonusPct = 20;

  return {
    dominantEra: maxCount >= 2 ? dominantEra : null,
    matchCount: maxCount,
    teamSize: activeChars.length,
    bonusPct,
    syncMultiplier: 1 + bonusPct / 100,
    badgeText:
      bonusPct > 0
        ? `${getEraLabel(dominantEra)} ${maxCount}/${activeChars.length} · โบนัส Sync +${bonusPct}%`
        : 'ทีมต่างยุค · Sync ปกติ (+0%)',
  };
}

export function getMaxEnergyCapsules(commanderLevel: number): number {
  return Math.min(160, 60 + Math.max(0, commanderLevel - 1) * 2);
}

export function getTodayDateKey(now: number = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialPatrolState(now: number = Date.now()): PatrolFarmingState {
  return {
    energyCapsules: 30,
    maxEnergyCapsules: 60,
    lastCapsuleRegenAt: now,
    syncPct: 0,
    syncCompletions: 0,
    selectedStageId: STAGES[0]?.id || '1-1',
    isPatrolling: false,
    patrolStartedAt: null,
    lastPatrolTickAt: null,
    totalPatrolRuns: 0,
    totalGemsFarmed: 0,
    totalCapsulesUsed: 0,
    capsuleExchangesToday: 0,
    lastExchangeDate: getTodayDateKey(now),
    pendingOfflineReport: null,
  };
}

export function normalizePatrolState(
  raw: Partial<PatrolFarmingState> | undefined,
  commanderLevel: number,
  now: number = Date.now()
): PatrolFarmingState {
  const base = createInitialPatrolState(now);
  const maxCaps = getMaxEnergyCapsules(commanderLevel);
  const validStageId = STAGES.some((s) => s.id === raw?.selectedStageId)
    ? (raw!.selectedStageId as string)
    : base.selectedStageId;
  const today = getTodayDateKey(now);
  const sameDay = raw?.lastExchangeDate === today;

  return {
    energyCapsules:
      typeof raw?.energyCapsules === 'number' && !Number.isNaN(raw.energyCapsules)
        ? Math.max(0, Math.floor(raw.energyCapsules))
        : base.energyCapsules,
    maxEnergyCapsules: maxCaps,
    lastCapsuleRegenAt:
      typeof raw?.lastCapsuleRegenAt === 'number' && raw.lastCapsuleRegenAt > 0
        ? raw.lastCapsuleRegenAt
        : now,
    syncPct:
      typeof raw?.syncPct === 'number' && !Number.isNaN(raw.syncPct)
        ? Math.max(0, Math.min(99.99, raw.syncPct))
        : 0,
    syncCompletions: Math.max(0, Math.floor(raw?.syncCompletions || 0)),
    selectedStageId: validStageId,
    isPatrolling: Boolean(raw?.isPatrolling),
    patrolStartedAt: typeof raw?.patrolStartedAt === 'number' ? raw.patrolStartedAt : null,
    lastPatrolTickAt: typeof raw?.lastPatrolTickAt === 'number' ? raw.lastPatrolTickAt : null,
    totalPatrolRuns: Math.max(0, Math.floor(raw?.totalPatrolRuns || 0)),
    totalGemsFarmed: Math.max(0, Math.floor(raw?.totalGemsFarmed || 0)),
    totalCapsulesUsed: Math.max(0, Math.floor(raw?.totalCapsulesUsed || 0)),
    capsuleExchangesToday: sameDay ? Math.max(0, Math.floor(raw?.capsuleExchangesToday || 0)) : 0,
    lastExchangeDate: today,
    pendingOfflineReport: raw?.pendingOfflineReport ?? null,
  };
}

export function getPatrolStage(stageId?: string): StageDefinition {
  return STAGES.find((s) => s.id === stageId) || STAGES[0];
}

export function getPatrolStageTier(stageId?: string): number {
  const idx = STAGES.findIndex((s) => s.id === stageId);
  return idx >= 0 ? idx + 1 : 1;
}

export interface PatrolRunRewards {
  syncGainPerRun: number;
  gemsPerSync100: number;
  goldPerRun: number;
  heroExpPerRun: number;
  tbExpPerRun: number;
  coreChance: number;
  skillChance: number;
  alloyChance: number;
}

export function getPatrolStageRewards(
  stageId: string,
  teamIds: (string | null)[]
): PatrolRunRewards {
  const tier = getPatrolStageTier(stageId); // 1..10
  const synergy = getTeamEraSyncInfo(teamIds);
  const baseSync = 11.5 + (tier - 1) * 0.35; // 11.5% .. 14.65% base
  const syncGainPerRun = Number((baseSync * synergy.syncMultiplier).toFixed(2));
  const gemsPerSync100 = 45 + (tier - 1) * 3; // 45 .. 72 Rider Gems per 100% Sync
  const goldPerRun = 65 + tier * 22;
  const heroExpPerRun = 55 + tier * 18;
  const tbExpPerRun = 14 + tier * 3; // Balanced Seven Knights pace!

  return {
    syncGainPerRun,
    gemsPerSync100,
    goldPerRun,
    heroExpPerRun,
    tbExpPerRun,
    coreChance: 0.16 + tier * 0.015,
    skillChance: 0.14 + tier * 0.012,
    alloyChance: 0.25 + tier * 0.02,
  };
}

export function getCapsuleRegenRemainingSec(patrol: PatrolFarmingState, now: number = Date.now()): number {
  if (patrol.energyCapsules >= patrol.maxEnergyCapsules) return 0;
  const elapsed = Math.max(0, Math.floor((now - patrol.lastCapsuleRegenAt) / 1000));
  const rem = CAPSULE_REGEN_SECONDS - (elapsed % CAPSULE_REGEN_SECONDS);
  return rem === CAPSULE_REGEN_SECONDS ? 0 : rem;
}

export function getCurrentRunRemainingSec(patrol: PatrolFarmingState, now: number = Date.now()): number {
  if (!patrol.isPatrolling || !patrol.lastPatrolTickAt) return PATROL_RUN_SECONDS;
  const elapsed = Math.max(0, (now - patrol.lastPatrolTickAt) / 1000);
  const rem = PATROL_RUN_SECONDS - (elapsed % PATROL_RUN_SECONDS);
  return Math.max(0, Math.ceil(rem));
}

export interface PatrolTickResult {
  changed: boolean;
  runsExecuted: number;
  report: PatrolOfflineReport | null;
  nextSave: PlayerSaveState;
}

/**
 * Applies natural capsule regen AND executes any completed live or offline patrol runs.
 */
export function advancePatrolProgress(
  save: PlayerSaveState,
  commanderLevel: number,
  now: number = Date.now(),
  opts?: { markOfflineReport?: boolean; maxOfflineSeconds?: number }
): PatrolTickResult {
  const prevPatrol = normalizePatrolState(save.patrol, commanderLevel, now);
  let energyCapsules = prevPatrol.energyCapsules;
  let lastCapsuleRegenAt = prevPatrol.lastCapsuleRegenAt;
  let changed = false;

  // 1. Natural capsule regen (+1 per 5 min up to maxEnergyCapsules)
  if (energyCapsules < prevPatrol.maxEnergyCapsules) {
    const regenElapsedSec = Math.max(0, Math.floor((now - lastCapsuleRegenAt) / 1000));
    const gained = Math.floor(regenElapsedSec / CAPSULE_REGEN_SECONDS);
    if (gained > 0) {
      const actualGain = Math.min(gained, prevPatrol.maxEnergyCapsules - energyCapsules);
      energyCapsules += actualGain;
      lastCapsuleRegenAt =
        energyCapsules >= prevPatrol.maxEnergyCapsules
          ? now
          : lastCapsuleRegenAt + gained * CAPSULE_REGEN_SECONDS * 1000;
      changed = true;
    }
  } else {
    lastCapsuleRegenAt = now;
  }

  let isPatrolling = prevPatrol.isPatrolling;
  let lastPatrolTickAt = prevPatrol.lastPatrolTickAt;
  let patrolStartedAt = prevPatrol.patrolStartedAt;
  let syncPct = prevPatrol.syncPct;
  let syncCompletions = prevPatrol.syncCompletions;
  let totalPatrolRuns = prevPatrol.totalPatrolRuns;
  let totalGemsFarmed = prevPatrol.totalGemsFarmed;
  let totalCapsulesUsed = prevPatrol.totalCapsulesUsed;
  let pendingOfflineReport = prevPatrol.pendingOfflineReport ?? null;

  const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  let runsExecuted = 0;
  let report: PatrolOfflineReport | null = null;

  let goldGained = 0;
  let expGained = 0;
  let tbExpGained = 0;
  let gemsGained = 0;
  let coreCrystalGained = 0;
  let skillModuleGained = 0;
  let gearAlloyGained = 0;
  let syncCompletedCount = 0;
  let elapsedSec = 0;

  if (isPatrolling && hasTeam && lastPatrolTickAt) {
    const maxSec = opts?.maxOfflineSeconds ?? PATROL_MAX_OFFLINE_SECONDS;
    elapsedSec = Math.min(maxSec, Math.max(0, Math.floor((now - lastPatrolTickAt) / 1000)));
    const possibleRuns = Math.floor(elapsedSec / PATROL_RUN_SECONDS);

    if (possibleRuns > 0) {
      if (energyCapsules <= 0) {
        isPatrolling = false;
        lastPatrolTickAt = null;
        changed = true;
      } else {
        const runsToExecute = Math.min(possibleRuns, energyCapsules);
        const rw = getPatrolStageRewards(prevPatrol.selectedStageId, save.teamIds);

        for (let i = 0; i < runsToExecute; i++) {
          energyCapsules -= 1;
          totalCapsulesUsed += 1;
          totalPatrolRuns += 1;
          runsExecuted += 1;

          goldGained += rw.goldPerRun;
          expGained += rw.heroExpPerRun;
          tbExpGained += rw.tbExpPerRun;

          if (Math.random() < rw.coreChance) coreCrystalGained += 1;
          if (Math.random() < rw.skillChance) skillModuleGained += 1;
          if (Math.random() < rw.alloyChance) gearAlloyGained += 1;

          syncPct += rw.syncGainPerRun;
          while (syncPct >= 100) {
            syncPct -= 100;
            syncCompletions += 1;
            syncCompletedCount += 1;
            gemsGained += rw.gemsPerSync100;
            totalGemsFarmed += rw.gemsPerSync100;
            // Bonus materials on every 100% Sync milestone
            coreCrystalGained += 1;
            skillModuleGained += 1;
            gearAlloyGained += 2;
          }
        }

        syncPct = Number(syncPct.toFixed(2));
        changed = true;

        if (energyCapsules <= 0) {
          isPatrolling = false;
          lastPatrolTickAt = null;
        } else if (elapsedSec >= maxSec) {
          lastPatrolTickAt = now;
        } else {
          lastPatrolTickAt += runsToExecute * PATROL_RUN_SECONDS * 1000;
        }

        report = {
          runs: runsExecuted,
          capsulesUsed: runsExecuted,
          syncCompletions: syncCompletedCount,
          gemsGained,
          goldGained,
          expGained,
          tbExpGained,
          coreCrystalGained,
          skillModuleGained,
          gearAlloyGained,
          elapsedSec,
        };

        if (opts?.markOfflineReport && runsExecuted >= 1) {
          pendingOfflineReport = report;
        }
      }
    }
  } else if (isPatrolling && (!hasTeam || energyCapsules <= 0)) {
    isPatrolling = false;
    lastPatrolTickAt = null;
    changed = true;
  }

  if (!changed) {
    return { changed: false, runsExecuted: 0, report: null, nextSave: save };
  }

  const nextPatrol: PatrolFarmingState = {
    ...prevPatrol,
    energyCapsules,
    lastCapsuleRegenAt,
    syncPct,
    syncCompletions,
    isPatrolling,
    patrolStartedAt: isPatrolling ? patrolStartedAt : null,
    lastPatrolTickAt,
    totalPatrolRuns,
    totalGemsFarmed,
    totalCapsulesUsed,
    pendingOfflineReport,
  };

  return {
    changed: true,
    runsExecuted,
    report,
    nextSave: {
      ...save,
      gold: save.gold + goldGained,
      expPool: save.expPool + expGained,
      gems: save.gems + gemsGained,
      commanderExp: (save.commanderExp || 0) + tbExpGained,
      materials: {
        ...save.materials,
        coreCrystal: (save.materials.coreCrystal || 0) + coreCrystalGained,
        skillModule: (save.materials.skillModule || 0) + skillModuleGained,
        gearAlloy: (save.materials.gearAlloy || 0) + gearAlloyGained,
      },
      patrol: nextPatrol,
    },
  };
}

/**
 * Executes 1 immediate patrol run using 1 real Rider Energy Capsule (no free cheat!).
 */
export function executeSingleInstantPatrol(
  save: PlayerSaveState,
  commanderLevel: number,
  now: number = Date.now()
): PatrolTickResult {
  const prevPatrol = normalizePatrolState(save.patrol, commanderLevel, now);
  const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  if (!hasTeam || prevPatrol.energyCapsules <= 0) {
    return { changed: false, runsExecuted: 0, report: null, nextSave: save };
  }

  const rw = getPatrolStageRewards(prevPatrol.selectedStageId, save.teamIds);
  let syncPct = prevPatrol.syncPct + rw.syncGainPerRun;
  let syncCompletions = prevPatrol.syncCompletions;
  let syncCompletedCount = 0;
  let gemsGained = 0;
  let coreCrystalGained = Math.random() < rw.coreChance ? 1 : 0;
  let skillModuleGained = Math.random() < rw.skillChance ? 1 : 0;
  let gearAlloyGained = Math.random() < rw.alloyChance ? 1 : 0;

  while (syncPct >= 100) {
    syncPct -= 100;
    syncCompletions += 1;
    syncCompletedCount += 1;
    gemsGained += rw.gemsPerSync100;
    coreCrystalGained += 1;
    skillModuleGained += 1;
    gearAlloyGained += 2;
  }

  syncPct = Number(syncPct.toFixed(2));
  const report: PatrolOfflineReport = {
    runs: 1,
    capsulesUsed: 1,
    syncCompletions: syncCompletedCount,
    gemsGained,
    goldGained: rw.goldPerRun,
    expGained: rw.heroExpPerRun,
    tbExpGained: rw.tbExpPerRun,
    coreCrystalGained,
    skillModuleGained,
    gearAlloyGained,
    elapsedSec: 0,
  };

  return {
    changed: true,
    runsExecuted: 1,
    report,
    nextSave: {
      ...save,
      gold: save.gold + rw.goldPerRun,
      expPool: save.expPool + rw.heroExpPerRun,
      gems: save.gems + gemsGained,
      commanderExp: (save.commanderExp || 0) + rw.tbExpPerRun,
      materials: {
        ...save.materials,
        coreCrystal: (save.materials.coreCrystal || 0) + coreCrystalGained,
        skillModule: (save.materials.skillModule || 0) + skillModuleGained,
        gearAlloy: (save.materials.gearAlloy || 0) + gearAlloyGained,
      },
      patrol: {
        ...prevPatrol,
        energyCapsules: prevPatrol.energyCapsules - 1,
        lastCapsuleRegenAt:
          prevPatrol.energyCapsules >= prevPatrol.maxEnergyCapsules
            ? now
            : prevPatrol.lastCapsuleRegenAt,
        syncPct,
        syncCompletions,
        totalPatrolRuns: prevPatrol.totalPatrolRuns + 1,
        totalGemsFarmed: prevPatrol.totalGemsFarmed + gemsGained,
        totalCapsulesUsed: prevPatrol.totalCapsulesUsed + 1,
      },
    },
  };
}

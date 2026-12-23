import { CHARACTER_MAP, CHARACTERS, EQUIPMENT_CATALOG, STAGES } from '../data/characters';
import { ARENA_COSMETICS, CRISIS_MISSIONS, RESEARCH_TECHS } from '../data/modesData';
import { MODE_UNLOCKS } from '../data/modeUnlocks';
import {
  evaluateEquippedRelics,
  generateRelic,
  normalizeRelicItem,
  OBTAINABLE_RELIC_SETS,
} from '../data/relics';
import { getRiderFormDef } from '../data/riderForms';
import { getRecommendedGraphicsSettings, normalizeGraphicsSettings } from './graphicsSettings';
import { getInfiniteStageBackdropUrl } from './infinityStageBackdrop';
import { sanitizeTeamMutualExclusion } from './mutekiUnlock';
import { DEFAULT_SOUND_SETTINGS, normalizeSoundSettings } from './soundFx';
import { createInitialPatrolState, normalizePatrolState } from './patrolFarming';
import { STORY_MAX_STAMINA, computeStoryStamina } from '../data/storyData';
import { createInitialMissionsState, getDayKey, normalizeMissionsState } from './missionsLogic';
import { isCharLocked, isRelicSetLocked } from '../data/contentLocks';
import {
  BaseProgressState,
  CharacterDefinition,
  EquipmentItem,
  GachaHistoryEntry,
  GachaRates,
  GameModeId,
  HeroProgress,
  HomeThemeId,
  PlayerSaveState,
  Rarity,
  ResearchTechId,
  StageDefinition,
  WishBannerId,
} from '../types/game';

export function commanderExpNeededForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  // Seven Knights-paced curve: slower, more rewarding Commander progression
  return Math.round(450 + (lv - 1) * 280 + Math.pow(Math.max(0, lv - 1), 1.95) * 85);
}

export function getTotalCommanderExpForLevel(targetLevel: number): number {
  let total = 0;
  for (let lv = 1; lv < targetLevel; lv++) {
    total += commanderExpNeededForLevel(lv);
  }
  return total;
}

export function getEffectiveCommanderExp(
  saveOrWins: number | Pick<PlayerSaveState, 'commanderExp' | 'totalBattlesWon'>
): number {
  if (typeof saveOrWins === 'number') {
    return Math.max(0, saveOrWins * 65);
  }
  if (typeof saveOrWins.commanderExp === 'number' && !Number.isNaN(saveOrWins.commanderExp)) {
    return Math.max(0, saveOrWins.commanderExp);
  }
  return Math.max(0, (saveOrWins.totalBattlesWon || 0) * 65);
}

export function getCommanderProgress(
  saveOrWins: number | Pick<PlayerSaveState, 'commanderExp' | 'totalBattlesWon'>
): {
  level: number;
  currentLevelExp: number;
  nextLevelExp: number;
  progressPct: number;
  totalExp: number;
} {
  const totalExp = getEffectiveCommanderExp(saveOrWins);
  let remaining = totalExp;
  let level = 1;
  while (level < 70) {
    const need = commanderExpNeededForLevel(level);
    if (remaining < need) {
      return {
        level,
        currentLevelExp: remaining,
        nextLevelExp: need,
        progressPct: Math.min(100, Math.round((remaining / need) * 100)),
        totalExp,
      };
    }
    remaining -= need;
    level += 1;
  }
  const capNeed = commanderExpNeededForLevel(70);
  return {
    level: 70,
    currentLevelExp: capNeed,
    nextLevelExp: capNeed,
    progressPct: 100,
    totalExp,
  };
}

export function getCommanderLevel(
  saveOrWins: number | Pick<PlayerSaveState, 'commanderExp' | 'totalBattlesWon'>
): number {
  return getCommanderProgress(saveOrWins).level;
}

export const SAVE_STORAGE_KEY = 'pixel_rider_save_v0_2';

// Authentic Genshin Impact Wish Base Rates mapped to Pixel Rider rarities
export const DEFAULT_GACHA_RATES: GachaRates = {
  UR: 0.6,   // 5-Star Tier (Soft pity at 74, Hard pity at 90)
  SSR: 1.5,  // 4-Star High Tier (Part of 5.1% 4-Star pool, Hard pity 10)
  SR: 3.6,   // 4-Star Tier (Part of 5.1% 4-Star pool, Hard pity 10)
  R: 94.3,   // 3-Star Tier
};

export interface WishBannerConfig {
  id: WishBannerId;
  title: string;
  subtitle: string;
  type: 'EVENT' | 'STANDARD';
  featuredUrId?: string;
  featuredUrIds?: string[];
  featured4Ids?: string[];
}

export const WISH_BANNERS: Record<WishBannerId, WishBannerConfig> = {
  EVENT_1: {
    id: 'EVENT_1',
    title: 'Golden Mighty Wish',
    subtitle: 'Character Event Wish I · Kuuga (UR) Rate-Up',
    type: 'EVENT',
    featuredUrId: 'PR-001',
    featured4Ids: ['PR-008', 'PR-009', 'PR-014'],
  },
  EVENT_2: {
    id: 'EVENT_2',
    title: 'Shining Horn Wish',
    subtitle: 'Character Event Wish II · Kamen Rider Agito Rate-Up',
    type: 'EVENT',
    featuredUrId: 'PR-002',
    featured4Ids: ['PR-005', 'PR-010', 'PR-013'],
  },
  STANDARD: {
    id: 'STANDARD',
    title: 'Rider Chronicle Wish',
    subtitle: 'Standard Wish · Kamen Riders Collection',
    type: 'STANDARD',
  },
  MYTHIC: {
    id: 'MYTHIC',
    title: 'My-th & Reiwa Rising Wish',
    subtitle: 'Event Wish · Zero-One, Geats, My-th & Mao (UR) + RID, Saber, Revi, Gotchard & Gavv Rate-Up!',
    type: 'EVENT',
    featuredUrId: 'PR-R07',
    featuredUrIds: ['PR-R01', 'PR-R04', 'PR-R07', 'PR-M02'],
    featured4Ids: ['PR-M01', 'PR-R02', 'PR-R03', 'PR-R05', 'PR-R06'],
  },
};

export const RARITY_COLORS: Record<Rarity, { text: string; border: string; bg: string; label: string }> = {
  R: {
    text: 'text-sky-300',
    border: 'border-sky-700/80',
    bg: 'bg-sky-950/40',
    label: 'R',
  },
  SR: {
    text: 'text-violet-300',
    border: 'border-violet-600/80',
    bg: 'bg-violet-950/40',
    label: 'SR',
  },
  SSR: {
    text: 'text-amber-300',
    border: 'border-amber-500/80',
    bg: 'bg-amber-950/40',
    label: 'SSR',
  },
  UR: {
    text: 'text-rose-300',
    border: 'border-rose-500',
    bg: 'bg-gradient-to-br from-red-950/70 via-amber-950/40 to-stone-950',
    label: 'UR',
  },
  SECRET: {
    text: 'text-fuchsia-200',
    border: 'border-fuchsia-400',
    bg: 'bg-gradient-to-br from-fuchsia-950/90 via-rose-950/70 to-[#080510]',
    label: 'SECRET',
  },
};

export function createInitialSaveState(): PlayerSaveState {
  const heroes: Record<string, HeroProgress> = {};

  CHARACTERS.forEach((char) => {
    heroes[char.id] = {
      charId: char.id,
      unlocked: false,
      level: 1,
      exp: 0,
      evolution: 0,
      skillLevel: 1,
      awakening: 0,
      shards: 0,
    };
  });

  const starterInventory: EquipmentItem[] = [
    {
      ...EQUIPMENT_CATALOG[0], // Iron Rider Saber R
      uid: 'item-init-1',
      equippedToCharId: null,
    },
    {
      ...EQUIPMENT_CATALOG[4], // Steel Plate R
      uid: 'item-init-2',
      equippedToCharId: null,
    },
  ];

  const now = Date.now();

  return {
    playerName: 'Commander',
    profile: {
      avatarCharId: 'PR-001',
      bannerId: 'banner-cyber-grid',
      frameId: 'frame-default',
      titleId: 'title-rookie',
      bio: 'พร้อมร่วมศึกข้ามมิติกับเหล่าไรเดอร์!',
      showcaseCharIds: [],
    },
    homeCustomization: {
      featuredRiderId: null,
      themeId: 'NIGHT_CITY',
    },
    gold: 2000,
    gems: 1800, // Starter Gems for first 10x tutorial wish + 1x wish
    starglitter: 0,
    expPool: 1200,
    dimensionCoins: 0,
    raidCoins: 0,
    towerMedals: 0,
    arenaPoints: 0,
    researchData: 60,
    baseEnergy: 60,
    materials: {
      coreCrystal: 8,
      skillModule: 5,
      gearAlloy: 12,
      relicRemains: 0,
      selfModelingResin: 0,
      formCatalyst: 0,
      maximumMightyXGashat: 0,
      hyperMutekiGashat: 0,
    },
    teamIds: [null, null, null],
    heroes,
    inventory: starterInventory,
    clearedStages: [],
    selectedStageId: '1-1',
    pityCounter: 0,
    urPityCounter: 0,
    eventPity5: 0,
    eventPity4: 0,
    eventGuaranteed5: false,
    eventGuaranteed4: false,
    standardPity5: 0,
    standardPity4: 0,
    gachaRates: { ...DEFAULT_GACHA_RATES },
    ratesConfirmed: true,
    summonHistory: [],
    lastIdleClaimAt: now - 1000 * 60 * 5,
    soundEnabled: true,
    soundSettings: { ...DEFAULT_SOUND_SETTINGS },
    graphicsSettings: getRecommendedGraphicsSettings(),
    totalBattlesWon: 0,
    commanderExp: 0,
    patrol: createInitialPatrolState(now),
    infiniteFloor: 1,
    infiniteBestFloor: 0,
    redeemedCodes: [],
    tutorialStep: 'NEED_SUMMON',
    modeTutorials: {
      completedModes: [],
      activeMode: null,
      phase: 'ALERT_UNLOCK',
      guideStep: 0,
    },
    dimension: {
      weeklyScore: 0,
      bestScore: 0,
      runsCleared: 0,
      activeRun: null,
    },
    crisis: {
      cleared: {},
    },
    raid: {
      dailyBestScore: 0,
      weeklyBestScore: 0,
      seasonBestScore: 0,
      totalDamageDealt: 0,
      coopContributionDamage: 0,
      claimedCoopMilestones: [],
      attemptsToday: 0,
    },
    tower: {
      highestFloor: 0,
      seasonBestFloor: 0,
      claimedMilestones: [],
    },
    base: {
      buildings: {
        commandCenter: 1,
        trainingRoom: 1,
        researchLab: 1,
        workshop: 1,
        energyReactor: 1,
        dispatchCenter: 1,
      },
      research: {
        atkBoost: 0,
        hpBoost: 0,
        defBoost: 0,
        spdBoost: 0,
      },
      dispatches: [],
      lastCollectAt: now - 1000 * 60 * 3,
    },
    arena: {
      rating: 1000,
      wins: 0,
      losses: 0,
      streak: 0,
      defenseTeamIds: [null, null, null],
      unlockedCosmetics: ['frame-default'],
      equippedCosmeticId: 'frame-default',
      seasonNumber: 1,
    },
    mythicEvent: {
      tokens: 300,
      summonTickets: 3,
      clearedStages: {},
      summonCount: 0,
      stepCounter: 0,
      pityCounter: 0,
      shopPurchases: {},
      claimedMissions: {},
    },
    riderChess: {
      matchesPlayed: 0,
      wins: 0,
      top4: 0,
      bestPlacement: 8,
      bestStage: '1-1',
      chessPoints: 0,
      threeStarMerges: 0,
    },
    storyMode: {
      stamina: STORY_MAX_STAMINA,
      maxStamina: STORY_MAX_STAMINA,
      lastStaminaRegenAt: now,
      stageStars: {},
      claimedChests: [],
      selectedEpisodeId: 'ep-1',
      selectedDifficulty: 'NORMAL',
      dailyRefillsUsed: 0,
      lastRefillDate: getDayKey(new Date(now)),
    },
    missions: createInitialMissionsState(new Date(now)),
  };
}

export function normalizeSaveState(parsed: Partial<PlayerSaveState> | null | undefined): PlayerSaveState {
  const initial = createInitialSaveState();
  if (!parsed || typeof parsed !== 'object') return initial;
  try {
    const hadLegacyExAidForm = Boolean(parsed.heroes?.['PR-020']?.formUnlocked);
    const hadMutekiUnit = Boolean(parsed.heroes?.['PR-020M']?.unlocked) || hadLegacyExAidForm;
    const mergedHeroes = Object.fromEntries(
      Object.entries({ ...initial.heroes, ...(parsed.heroes || {}) })
        .filter(([id]) => Boolean(CHARACTER_MAP[id]))
        .map(([id, h]) => {
          if (id === 'PR-020') {
            return [
              id,
              {
                ...h,
                formUnlocked: false,
                activeForm: 'BASE' as const,
              },
            ];
          }
          if (id === 'PR-020M') {
            return [
              id,
              {
                ...h,
                unlocked: hadMutekiUnit,
                formUnlocked: false,
                activeForm: 'BASE' as const,
              },
            ];
          }
          if (isCharLocked(id)) {
            return [
              id,
              {
                ...h,
                unlocked: false,
                formUnlocked: false,
                activeForm: 'BASE' as const,
              },
            ];
          }
          return [
            id,
            {
              ...h,
              formUnlocked: Boolean(h?.formUnlocked),
              activeForm: h?.formUnlocked && h?.activeForm === 'FINAL' ? ('FINAL' as const) : ('BASE' as const),
            },
          ];
        })
    );
    const sanitizeSlotIds = (ids: (string | null)[]) =>
      sanitizeTeamMutualExclusion(
        ids.map((id) => (id && CHARACTER_MAP[id] && !isCharLocked(id) ? id : null))
      );
    const cleanTeamIds = sanitizeSlotIds(
      Array.isArray(parsed.teamIds) && parsed.teamIds.length === 3 ? parsed.teamIds : initial.teamIds
    );
    const normalizedSound = normalizeSoundSettings(
      parsed.soundSettings,
      parsed.soundEnabled ?? true
    );
    const normalizedGraphics = normalizeGraphicsSettings(parsed.graphicsSettings);
    return {
      ...initial,
      ...parsed,
      soundEnabled: normalizedSound.masterEnabled && normalizedSound.masterVolume > 0,
      soundSettings: normalizedSound,
      graphicsSettings: normalizedGraphics,
      heroes: mergedHeroes,
      inventory: Array.isArray(parsed.inventory)
        ? parsed.inventory.map((item) => {
            const norm = normalizeRelicItem(item);
            if (
              norm.equippedToCharId &&
              (!CHARACTER_MAP[norm.equippedToCharId] ||
                isCharLocked(norm.equippedToCharId) ||
                isRelicSetLocked(norm.setId))
            ) {
              return { ...norm, equippedToCharId: null };
            }
            return norm;
          })
        : initial.inventory,
      teamIds: cleanTeamIds,
      gachaRates: parsed.gachaRates || initial.gachaRates,
      starglitter: parsed.starglitter ?? 0,
      dimensionCoins: parsed.dimensionCoins ?? 0,
      raidCoins: parsed.raidCoins ?? 0,
      towerMedals: parsed.towerMedals ?? 0,
      arenaPoints: parsed.arenaPoints ?? 0,
      researchData: parsed.researchData ?? initial.researchData,
      baseEnergy: parsed.baseEnergy ?? initial.baseEnergy,
      commanderExp:
        typeof parsed.commanderExp === 'number'
          ? Math.max(0, parsed.commanderExp)
          : (parsed.totalBattlesWon || 0) * 65,
      infiniteFloor: Math.max(1, parsed.infiniteFloor ?? 1),
      infiniteBestFloor: Math.max(0, parsed.infiniteBestFloor ?? parsed.clearedStages?.length ?? 0),
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
      modeTutorials: {
        completedModes: Array.isArray(parsed.modeTutorials?.completedModes)
          ? (parsed.modeTutorials!.completedModes as GameModeId[])
          : [],
        activeMode: parsed.modeTutorials?.activeMode ?? null,
        phase: parsed.modeTutorials?.phase === 'GUIDE_INSIDE' ? 'GUIDE_INSIDE' : 'ALERT_UNLOCK',
        guideStep: parsed.modeTutorials?.guideStep === 1 ? 1 : 0,
      },
      materials: {
        ...initial.materials,
        ...(parsed.materials || {}),
        relicRemains: parsed.materials?.relicRemains ?? 0,
        selfModelingResin: parsed.materials?.selfModelingResin ?? 0,
        formCatalyst: parsed.materials?.formCatalyst ?? 0,
        maximumMightyXGashat:
          parsed.materials?.maximumMightyXGashat ?? (hadMutekiUnit ? 1 : 0),
        hyperMutekiGashat:
          parsed.materials?.hyperMutekiGashat ?? (hadMutekiUnit ? 1 : 0),
      },
      eventPity5: parsed.eventPity5 ?? parsed.urPityCounter ?? 0,
      eventPity4: parsed.eventPity4 ?? 0,
      eventGuaranteed5: parsed.eventGuaranteed5 ?? false,
      eventGuaranteed4: parsed.eventGuaranteed4 ?? false,
      standardPity5: parsed.standardPity5 ?? 0,
      standardPity4: parsed.standardPity4 ?? 0,
      dimension: { ...initial.dimension, ...(parsed.dimension || {}) },
      crisis: { ...initial.crisis, ...(parsed.crisis || {}) },
      raid: { ...initial.raid, ...(parsed.raid || {}) },
      tower: { ...initial.tower, ...(parsed.tower || {}) },
      base: {
        ...initial.base,
        ...(parsed.base || {}),
        buildings: { ...initial.base.buildings, ...(parsed.base?.buildings || {}) },
        research: {
          atkBoost: parsed.base?.research?.atkBoost ?? initial.base.research.atkBoost,
          hpBoost: parsed.base?.research?.hpBoost ?? initial.base.research.hpBoost,
          defBoost: parsed.base?.research?.defBoost ?? initial.base.research.defBoost,
          spdBoost: parsed.base?.research?.spdBoost ?? initial.base.research.spdBoost,
        },
        dispatches: Array.isArray(parsed.base?.dispatches)
          ? parsed.base.dispatches.map((d) => ({
              ...d,
              riderIds: Array.isArray(d.riderIds)
                ? d.riderIds.filter((id) => Boolean(CHARACTER_MAP[id]) && !isCharLocked(id))
                : [],
            }))
          : [],
      },
      arena: {
        ...initial.arena,
        ...(parsed.arena || {}),
        defenseTeamIds: sanitizeSlotIds(
          Array.isArray(parsed.arena?.defenseTeamIds) && parsed.arena.defenseTeamIds.length === 3
            ? parsed.arena.defenseTeamIds
            : Array.isArray(parsed.teamIds) && parsed.teamIds.length === 3
              ? [...parsed.teamIds]
              : initial.arena.defenseTeamIds
        ),
        unlockedCosmetics: parsed.arena?.unlockedCosmetics?.length
          ? parsed.arena.unlockedCosmetics
          : initial.arena.unlockedCosmetics,
      },
      mythicEvent: {
        ...initial.mythicEvent,
        ...(parsed.mythicEvent || {}),
        tokens: parsed.mythicEvent?.tokens ?? 300,
        summonTickets: parsed.mythicEvent?.summonTickets ?? 3,
        clearedStages: parsed.mythicEvent?.clearedStages ?? {},
        summonCount: parsed.mythicEvent?.summonCount ?? 0,
        stepCounter: parsed.mythicEvent?.stepCounter ?? 0,
        pityCounter: parsed.mythicEvent?.pityCounter ?? 0,
        shopPurchases: parsed.mythicEvent?.shopPurchases ?? {},
        claimedMissions: parsed.mythicEvent?.claimedMissions ?? {},
      },
      riderChess: {
        ...initial.riderChess!,
        ...(parsed.riderChess || {}),
      },
      storyMode: (() => {
        const raw = parsed.storyMode;
        const maxS = raw?.maxStamina || STORY_MAX_STAMINA;
        const reg = computeStoryStamina(
          typeof raw?.stamina === 'number' ? raw.stamina : maxS,
          maxS,
          typeof raw?.lastStaminaRegenAt === 'number' ? raw.lastStaminaRegenAt : Date.now()
        );
        return {
          ...initial.storyMode!,
          ...(raw || {}),
          stamina: reg.stamina,
          maxStamina: maxS,
          lastStaminaRegenAt: reg.lastStaminaRegenAt,
          stageStars: raw?.stageStars && typeof raw.stageStars === 'object' ? raw.stageStars : {},
          claimedChests: Array.isArray(raw?.claimedChests) ? raw.claimedChests : [],
          selectedEpisodeId: raw?.selectedEpisodeId || 'ep-1',
          selectedDifficulty:
            raw?.selectedDifficulty === 'HARD' || raw?.selectedDifficulty === 'DARK'
              ? raw.selectedDifficulty
              : 'NORMAL',
          dailyRefillsUsed: typeof raw?.dailyRefillsUsed === 'number' ? raw.dailyRefillsUsed : 0,
          lastRefillDate: raw?.lastRefillDate || getDayKey(),
        };
      })(),
      missions: normalizeMissionsState(parsed.missions),
      profile: {
        avatarCharId:
          parsed.profile?.avatarCharId &&
          CHARACTER_MAP[parsed.profile.avatarCharId] &&
          !isCharLocked(parsed.profile.avatarCharId)
            ? parsed.profile.avatarCharId
            : cleanTeamIds.find((id): id is string => Boolean(id)) || initial.profile!.avatarCharId,
        bannerId: parsed.profile?.bannerId || initial.profile!.bannerId,
        frameId: parsed.profile?.frameId || parsed.arena?.equippedCosmeticId || initial.profile!.frameId,
        titleId: parsed.profile?.titleId || initial.profile!.titleId,
        bio: typeof parsed.profile?.bio === 'string' ? parsed.profile.bio.slice(0, 120) : initial.profile!.bio,
        showcaseCharIds: Array.isArray(parsed.profile?.showcaseCharIds)
          ? parsed.profile.showcaseCharIds
              .filter((id): id is string => Boolean(id && CHARACTER_MAP[id] && !isCharLocked(id)))
              .slice(0, 3)
          : cleanTeamIds.filter((id): id is string => Boolean(id)).slice(0, 3),
      },
      homeCustomization: (() => {
        const raw = parsed.homeCustomization;
        const validThemes: HomeThemeId[] = ['NIGHT_CITY', 'CYBER_CORE', 'GOLDEN_DAWN'];
        const themeId: HomeThemeId =
          raw?.themeId && validThemes.includes(raw.themeId) ? raw.themeId : 'NIGHT_CITY';
        const candidateId = raw?.featuredRiderId;
        const featuredRiderId =
          candidateId &&
          CHARACTER_MAP[candidateId] &&
          !isCharLocked(candidateId) &&
          Boolean(mergedHeroes[candidateId]?.unlocked)
            ? candidateId
            : null;
        return { featuredRiderId, themeId };
      })(),
      patrol: normalizePatrolState(
        parsed.patrol,
        getCommanderLevel({
          commanderExp:
            typeof parsed.commanderExp === 'number'
              ? Math.max(0, parsed.commanderExp)
              : (parsed.totalBattlesWon || 0) * 65,
          totalBattlesWon: parsed.totalBattlesWon || 0,
        })
      ),
    };
  } catch {
    return initial;
  }
}

export function getAccountStorageKey(uid?: string | null): string {
  return uid ? `${SAVE_STORAGE_KEY}_uid_${uid}` : SAVE_STORAGE_KEY;
}

export function loadSaveState(storageKey: string = SAVE_STORAGE_KEY): PlayerSaveState {
  if (typeof window === 'undefined') return createInitialSaveState();
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveState>;
    return normalizeSaveState(parsed);
  } catch {
    return createInitialSaveState();
  }
}

export function persistSaveState(state: PlayerSaveState, storageKey: string = SAVE_STORAGE_KEY): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function expNeededForLevel(level: number): number {
  const lv = Math.max(1, level);
  // Balanced progression: hero leveling feels earned via Patrol Farming
  return Math.round(240 * Math.pow(1.165, lv - 1) + (lv - 1) * 140);
}

export function getResearchBonusPct(
  research: Record<ResearchTechId, number> | undefined,
  techId: ResearchTechId
): number {
  if (!research) return 0;
  const cfg = RESEARCH_TECHS.find((t) => t.id === techId);
  return (research[techId] || 0) * (cfg?.perLevelPct || 0);
}

export function computeHeroStats(
  char: CharacterDefinition,
  progress: HeroProgress,
  inventory: EquipmentItem[],
  baseResearch?: Record<ResearchTechId, number>
) {
  const lvlFactor = 1 + (progress.level - 1) * 0.045;
  const evoFactor = 1 + progress.evolution * 0.1;
  const awakFactor = 1 + progress.awakening * 0.08;
  const totalMult = lvlFactor * evoFactor * awakFactor;

  const resHp = 1 + getResearchBonusPct(baseResearch, 'hpBoost') / 100;
  const resAtk = 1 + getResearchBonusPct(baseResearch, 'atkBoost') / 100;
  const resDef = 1 + getResearchBonusPct(baseResearch, 'defBoost') / 100;
  const resSpd = 1 + getResearchBonusPct(baseResearch, 'spdBoost') / 100;

  const equipped = inventory.filter((item) => item.equippedToCharId === char.id);
  const relicEval = evaluateEquippedRelics(equipped);
  const isFinalForm = Boolean(progress.formUnlocked && progress.activeForm === 'FINAL');
  const formDef = isFinalForm ? getRiderFormDef(char.id) : null;

  const baseHp = Math.round(char.baseStats.hp * totalMult);
  const baseAtk = Math.round(char.baseStats.atk * totalMult);
  const baseDef = Math.round(char.baseStats.def * totalMult);
  const baseSpd = Math.round(char.baseStats.spd * (1 + progress.awakening * 0.02));

  const hp = Math.round(
    (baseHp * (1 + (relicEval.pctHp + (formDef?.statBonus.hpPct || 0)) / 100) + relicEval.flatHp) * resHp
  );
  const atk = Math.round(
    (baseAtk * (1 + (relicEval.pctAtk + (formDef?.statBonus.atkPct || 0)) / 100) + relicEval.flatAtk) * resAtk
  );
  const def = Math.round(
    (baseDef * (1 + (relicEval.pctDef + (formDef?.statBonus.defPct || 0)) / 100) + relicEval.flatDef) * resDef
  );
  const spd = Math.round(
    (baseSpd * (1 + relicEval.pctSpd / 100) + relicEval.flatSpd + (formDef?.statBonus.spdAdd || 0)) * resSpd
  );

  const critRatePct = 15 + relicEval.critRatePct + (formDef?.statBonus.critRateAdd || 0);
  const critDmgPct = 150 + relicEval.critDmgPct + (formDef?.statBonus.critDmgAdd || 0);
  const startEnergyBonus = relicEval.startEnergyBonus;

  const power = Math.round(
    hp * 0.6 +
      atk * 4.5 +
      def * 3.0 +
      spd * 2.0 +
      (critRatePct - 15) * 18 +
      (critDmgPct - 150) * 10 +
      startEnergyBonus * 8 +
      (progress.skillLevel - 1) * 80
  );

  return {
    hp,
    atk,
    def,
    spd,
    power,
    equipped,
    critRatePct,
    critDmgPct,
    startEnergyBonus,
    relicBonuses: {
      basicEnergyGainPct: relicEval.basicEnergyGainPct,
      counterDmgPct: relicEval.counterDmgPct,
      energyRegenEffPct: relicEval.energyRegenEffPct,
      shieldStrengthPct: relicEval.shieldStrengthPct,
      multiHitDmgPct: relicEval.multiHitDmgPct,
      healEffPct: relicEval.healEffPct,
      regenEffPct: relicEval.regenEffPct,
      debuffedDmgPct: relicEval.debuffedDmgPct,
      lifestealPct: relicEval.lifestealPct,
      bonusApChancePct: relicEval.bonusApChancePct,
      spdDiffDmgPct: relicEval.spdDiffDmgPct,
      effectResPct: relicEval.effectResPct,
      defPenPct: relicEval.defPenPct,
      burnDmgPct: relicEval.burnDmgPct,
      followUpDmgPct: relicEval.followUpDmgPct,
      bossDmgCutPct: relicEval.bossDmgCutPct,
    },
    activeFourPieceSetIds: relicEval.activeFourPieceSetIds,
    activeSets: relicEval.activeSets,
    activeForm: (isFinalForm ? 'FINAL' : 'BASE') as 'BASE' | 'FINAL',
    formDef,
  };
}

export function computeTeamPower(save: PlayerSaveState, customTeamIds?: (string | null)[]): number {
  const ids = customTeamIds || save.teamIds;
  return ids.reduce((sum, id) => {
    if (!id) return sum;
    const char = CHARACTER_MAP[id];
    const prog = save.heroes[id];
    if (!char || !prog || !prog.unlocked) return sum;
    return sum + computeHeroStats(char, prog, save.inventory, save.base?.research).power;
  }, 0);
}

export function calculateBaseOfflineProduction(base: BaseProgressState) {
  const ccLvl = base.buildings.commandCenter || 1;
  const maxHours = 6 + ccLvl * 2;
  const elapsedSec = Math.max(0, Math.min(maxHours * 3600, Math.floor((Date.now() - base.lastCollectAt) / 1000)));
  const minutes = elapsedSec / 60;

  const exp = Math.floor(minutes * (16 + (base.buildings.trainingRoom || 1) * 14));
  const researchData = Math.floor(minutes * (1.2 + (base.buildings.researchLab || 1) * 1.1));
  const gearAlloy = Math.floor((elapsedSec / 180) * (1 + (base.buildings.workshop || 1) * 0.6));
  const energy = Math.floor(minutes * (1.5 + (base.buildings.energyReactor || 1) * 1.2));
  const gold = Math.floor(minutes * (20 + ccLvl * 12));

  return { elapsedSec, maxHours, exp, researchData, gearAlloy, energy, gold };
}

export const IDLE_MIN_CLAIM_SEC = 60;

export function calculateIdleRewards(lastClaimAt: number, clearedCount: number) {
  const elapsedSec = Math.max(0, Math.min(60 * 60 * 8, Math.floor((Date.now() - lastClaimAt) / 1000)));
  const minutes = elapsedSec / 60;
  const tierBonus = 1 + clearedCount * 0.15;
  const gold = Math.max(10, Math.floor(minutes * 14 * tierBonus));
  const exp = Math.max(6, Math.floor(minutes * 9 * tierBonus));
  return { elapsedSec, gold, exp };
}

export function shardsForDuplicate(rarity: Rarity): number {
  if (rarity === 'SECRET') return 80;
  if (rarity === 'UR') return 60;
  if (rarity === 'SSR') return 35;
  if (rarity === 'SR') return 20;
  return 10;
}

export function starglitterForPull(rarity: Rarity, isNew: boolean): number {
  if (rarity === 'SECRET') return isNew ? 15 : 35;
  if (rarity === 'UR') return isNew ? 10 : 25;
  if (rarity === 'SSR') return isNew ? 3 : 6;
  if (rarity === 'SR') return isNew ? 2 : 4;
  return 0;
}

export interface WishResultItem {
  char: CharacterDefinition;
  isNew: boolean;
  shardsGained: number;
  starglitterGained: number;
  pityOutcome?: 'WON_50_50' | 'GUARANTEED' | 'LOST_50_50' | 'STANDARD';
}

export function rollGachaPull(
  count: 1 | 10,
  bannerId: WishBannerId,
  save: PlayerSaveState
): {
  results: WishResultItem[];
  nextEventPity5: number;
  nextEventPity4: number;
  nextEventGuaranteed5: boolean;
  nextEventGuaranteed4: boolean;
  nextStandardPity5: number;
  nextStandardPity4: number;
  totalStarglitterGained: number;
  historyEntries: GachaHistoryEntry[];
} {
  const banner = WISH_BANNERS[bannerId];
  const isEvent = banner.type === 'EVENT';

  let pity5 = isEvent ? save.eventPity5 : save.standardPity5;
  let pity4 = isEvent ? save.eventPity4 : save.standardPity4;
  let guaranteed5 = save.eventGuaranteed5;
  let guaranteed4 = save.eventGuaranteed4;

  const tempUnlocked = new Set(
    Object.values(save.heroes)
      .filter((h) => h.unlocked)
      .map((h) => h.charId)
  );

  const rates = save.gachaRates;
  const results: WishResultItem[] = [];
  const historyEntries: GachaHistoryEntry[] = [];
  let totalStarglitterGained = 0;

  const base4Total = Math.max(0.1, rates.SSR + rates.SR);
  const ssrShareWithin4 = rates.SSR / base4Total;

  for (let i = 0; i < count; i++) {
    pity5 += 1;
    pity4 += 1;

    // Genshin 5★ Soft Pity starts at pull 74 (+6% per pull), Hard Pity at 90 (100%)
    const effectiveUrRate =
      pity5 >= 90 ? 100 : pity5 >= 74 ? Math.min(100, rates.UR + (pity5 - 73) * 6.0) : rates.UR;

    // Genshin 4★ Soft Pity at pull 9 (+51%), Hard Pity at 10 (100%)
    const effective4Rate =
      pity4 >= 10 ? 100 : pity4 === 9 ? Math.min(100, base4Total + 51.0) : base4Total;

    const roll5 = Math.random() * 100;
    let rolledRarity: Rarity;

    if (roll5 < effectiveUrRate) {
      rolledRarity = 'UR';
      pity5 = 0;
      // In Genshin, a 5★ roll resets 5★ pity; 4★ guarantee shifts if 4★ pity was 10
    } else {
      const roll4 = Math.random() * 100;
      if (roll4 < effective4Rate || (count === 10 && i === 9 && !results.some((r) => r.char.rarity !== 'R'))) {
        rolledRarity = Math.random() < ssrShareWithin4 ? 'SSR' : 'SR';
        pity4 = 0;
      } else {
        rolledRarity = 'R';
      }
    }

    let chosen: CharacterDefinition;
    let pityOutcome: WishResultItem['pityOutcome'] = isEvent ? undefined : 'STANDARD';

    if (isEvent && rolledRarity === 'UR' && (banner.featuredUrIds?.length || banner.featuredUrId)) {
      const urIds = banner.featuredUrIds?.length
        ? banner.featuredUrIds
        : banner.featuredUrId
          ? [banner.featuredUrId]
          : [];
      const featuredUrPool = urIds
        .map((id) => CHARACTER_MAP[id])
        .filter((c): c is CharacterDefinition => Boolean(c) && !isCharLocked(c.id));
      const urIdSet = new Set(featuredUrPool.map((c) => c.id));
      const offBannerUrs = CHARACTERS.filter(
        (c) =>
          c.rarity === 'UR' &&
          !c.isLimited &&
          !c.secretExclusive &&
          !isCharLocked(c.id) &&
          !urIdSet.has(c.id)
      );
      const pickFeaturedUr = () =>
        featuredUrPool[Math.floor(Math.random() * featuredUrPool.length)] ||
        offBannerUrs[0] ||
        CHARACTERS[0];

      if (guaranteed5) {
        chosen = pickFeaturedUr();
        guaranteed5 = false;
        pityOutcome = 'GUARANTEED';
      } else if (Math.random() < 0.5) {
        chosen = pickFeaturedUr();
        guaranteed5 = false;
        pityOutcome = 'WON_50_50';
      } else {
        chosen = offBannerUrs[Math.floor(Math.random() * offBannerUrs.length)] || pickFeaturedUr();
        guaranteed5 = true;
        pityOutcome = 'LOST_50_50';
      }
    } else if (isEvent && (rolledRarity === 'SSR' || rolledRarity === 'SR') && banner.featured4Ids?.length) {
      const featured4Pool = banner.featured4Ids
        .map((id) => CHARACTER_MAP[id])
        .filter((c): c is CharacterDefinition => Boolean(c) && !isCharLocked(c.id));
      const sameTierFeatured = featured4Pool.filter((c) => c.rarity === rolledRarity);
      const featuredPickPool = sameTierFeatured.length > 0 ? sameTierFeatured : featured4Pool;
      const all4Pool = CHARACTERS.filter(
        (c) =>
          (c.rarity === 'SSR' || c.rarity === 'SR') &&
          !c.isLimited &&
          !c.secretExclusive &&
          !isCharLocked(c.id)
      );
      const offBanner4Pool = all4Pool.filter((c) => !banner.featured4Ids?.includes(c.id));

      if (guaranteed4) {
        chosen = featuredPickPool[Math.floor(Math.random() * featuredPickPool.length)] || all4Pool[0];
        guaranteed4 = false;
        pityOutcome = 'GUARANTEED';
      } else if (Math.random() < 0.5) {
        chosen = featuredPickPool[Math.floor(Math.random() * featuredPickPool.length)] || all4Pool[0];
        guaranteed4 = false;
        pityOutcome = 'WON_50_50';
      } else {
        const sameTierOff = offBanner4Pool.filter((c) => c.rarity === rolledRarity);
        const pickFrom = sameTierOff.length > 0 ? sameTierOff : offBanner4Pool;
        chosen = pickFrom[Math.floor(Math.random() * pickFrom.length)] || all4Pool[0];
        guaranteed4 = true;
        pityOutcome = 'LOST_50_50';
      }
    } else {
      const pool = CHARACTERS.filter(
        (c) => c.rarity === rolledRarity && !c.isLimited && !c.secretExclusive && !isCharLocked(c.id)
      );
      chosen = pool[Math.floor(Math.random() * pool.length)] || CHARACTERS[0];
    }

    const isNew = !tempUnlocked.has(chosen.id);
    if (isNew) tempUnlocked.add(chosen.id);
    const shardsGained = isNew ? 0 : shardsForDuplicate(chosen.rarity);
    const starglitterGained = starglitterForPull(chosen.rarity, isNew);
    totalStarglitterGained += starglitterGained;

    results.push({ char: chosen, isNew, shardsGained, starglitterGained, pityOutcome });
    historyEntries.push({
      id: `pull-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      bannerName: banner.title,
      charId: chosen.id,
      charName: chosen.name,
      rarity: chosen.rarity,
      isNew,
      shardsGained,
      starglitterGained,
      pityOutcome,
    });
  }

  // New-player tutorial guarantee on Standard banner: at least 1 standard SSR DPS rider
  const isTutorialStandardGuarantee =
    save.tutorialStep === 'NEED_SUMMON' && bannerId === 'STANDARD' && count >= 10;
  if (
    isTutorialStandardGuarantee &&
    !results.some((r) => r.char.rarity === 'SSR' && r.char.role === 'DPS')
  ) {
    const ssrDpsPool = CHARACTERS.filter(
      (c) => c.rarity === 'SSR' && c.role === 'DPS' && !c.isLimited && !c.secretExclusive && !isCharLocked(c.id)
    );
    if (ssrDpsPool.length > 0) {
      let replaceIdx = -1;
      for (let idx = results.length - 1; idx >= 0; idx -= 1) {
        if (results[idx].char.rarity === 'R') {
          replaceIdx = idx;
          break;
        }
      }
      if (replaceIdx === -1) {
        for (let idx = results.length - 1; idx >= 0; idx -= 1) {
          if (results[idx].char.rarity === 'SR') {
            replaceIdx = idx;
            break;
          }
        }
      }
      if (replaceIdx === -1) {
        for (let idx = results.length - 1; idx >= 0; idx -= 1) {
          if (results[idx].char.rarity !== 'UR') {
            replaceIdx = idx;
            break;
          }
        }
      }
      if (replaceIdx === -1) {
        replaceIdx = results.length - 1;
      }

      const guaranteedChar = ssrDpsPool[Math.floor(Math.random() * ssrDpsPool.length)];
      const prevEntry = results[replaceIdx];
      const alreadyInResults = results.some(
        (r, idx) => idx !== replaceIdx && r.char.id === guaranteedChar.id
      );
      const isNew = !alreadyInResults && !Object.values(save.heroes).some(
        (h) => h.unlocked && h.charId === guaranteedChar.id
      );
      const shardsGained = isNew ? 0 : shardsForDuplicate(guaranteedChar.rarity);
      const starglitterGained = starglitterForPull(guaranteedChar.rarity, isNew);

      totalStarglitterGained = totalStarglitterGained - prevEntry.starglitterGained + starglitterGained;
      results[replaceIdx] = {
        char: guaranteedChar,
        isNew,
        shardsGained,
        starglitterGained,
        pityOutcome: 'GUARANTEED',
      };
      historyEntries[replaceIdx] = {
        ...historyEntries[replaceIdx],
        charId: guaranteedChar.id,
        charName: guaranteedChar.name,
        rarity: guaranteedChar.rarity,
        isNew,
        shardsGained,
        starglitterGained,
        pityOutcome: 'GUARANTEED',
      };
      pity4 = 0;
    }
  }

  return {
    results,
    nextEventPity5: isEvent ? pity5 : save.eventPity5,
    nextEventPity4: isEvent ? pity4 : save.eventPity4,
    nextEventGuaranteed5: guaranteed5,
    nextEventGuaranteed4: guaranteed4,
    nextStandardPity5: isEvent ? save.standardPity5 : pity5,
    nextStandardPity4: isEvent ? save.standardPity4 : pity4,
    totalStarglitterGained,
    historyEntries,
  };
}

export function createRandomEquipmentDrop(stageIdx: number): EquipmentItem {
  const rarity: Rarity = stageIdx >= 8 ? 'SSR' : stageIdx >= 4 ? 'SR' : 'R';
  return generateRelic({ rarity });
}

export function createEquipmentByRarity(rarity: Rarity): EquipmentItem {
  if (rarity === 'SECRET') {
    return generateRelic({ rarity: 'SECRET', setId: 'evolto-blackhole', forceSecret: true });
  }
  return generateRelic({ rarity });
}

const INFINITE_BOSS_ROTATION: Array<{
  name: string;
  spriteId: 'evolto-ultimate' | 'ohma-zi-o' | 'evolto-cobra' | 'kamen-rider-cronus' | 'kamen-rider-gemn-zombie' | 'kamen-rider-ark-zero' | 'shadow-moon';
  element: StageDefinition['enemies'][number]['element'];
  skillName: string;
}> = [
  { name: 'Evolto (Black Hole)', spriteId: 'evolto-ultimate', element: 'Shadow', skillName: 'Black Hole Finish' },
  { name: 'Ohma Zi-O', spriteId: 'ohma-zi-o', element: 'Shadow', skillName: 'Oma Zi-O Hissatsu' },
  { name: 'Evolto (Cobra Form)', spriteId: 'evolto-cobra', element: 'Fire', skillName: 'Evoltic Finish' },
  { name: 'Kamen Rider Cronus', spriteId: 'kamen-rider-cronus', element: 'Wind', skillName: 'Pause Critical Crews' },
  { name: 'Kamen Rider Gemn', spriteId: 'kamen-rider-gemn-zombie', element: 'Shadow', skillName: 'Critical Dead' },
  { name: 'Kamen Rider Ark-Zero', spriteId: 'kamen-rider-ark-zero', element: 'Shadow', skillName: 'All Extinction' },
  { name: 'Shadow Moon', spriteId: 'shadow-moon', element: 'Shadow', skillName: 'Satan Saber Slash' },
];

export function buildInfiniteStage(floor: number): StageDefinition {
  const safeFloor = Math.max(1, Math.floor(floor));
  const base = STAGES[(safeFloor - 1) % STAGES.length];
  const extraSteps = Math.max(0, safeFloor - STAGES.length);
  const earlyRamp = 1 + (safeFloor - 1) * 0.085;
  const hpMult = earlyRamp * (extraSteps === 0 ? 1 : 1 + extraSteps * 0.22 + Math.pow(extraSteps, 1.32) * 0.065);
  const atkMult = earlyRamp * (extraSteps === 0 ? 0.96 : 1 + extraSteps * 0.145 + Math.pow(extraSteps, 1.2) * 0.036);
  const defMult = earlyRamp * (extraSteps === 0 ? 0.94 : 1 + extraSteps * 0.12);
  const recMult = (1 + (safeFloor - 1) * 0.11) * (extraSteps === 0 ? 1 : 1 + extraSteps * 0.22 + Math.pow(extraSteps, 1.26) * 0.055);
  const rewardScale = 0.85 + (safeFloor - 1) * 0.06 + extraSteps * 0.18;
  const isBossFloor = safeFloor % 3 === 0 || base.isBossStage;
  const cleanTitle = base.name.replace(/^\d+-\d+\s*·\s*/, '');

  const enemies = base.enemies.map((e, idx) => {
    const isLast = idx === base.enemies.length - 1;
    const bossOverride =
      extraSteps > 0 && isBossFloor && isLast
        ? INFINITE_BOSS_ROTATION[Math.floor(safeFloor / 3) % INFINITE_BOSS_ROTATION.length]
        : null;

    return {
      ...e,
      id: `inf-${safeFloor}-${e.id}-${idx}`,
      name: bossOverride ? bossOverride.name : e.name,
      isBoss: bossOverride ? true : e.isBoss,
      spriteId: bossOverride ? bossOverride.spriteId : e.spriteId,
      element: bossOverride ? bossOverride.element : e.element,
      skillName: bossOverride ? bossOverride.skillName : e.skillName,
      level: e.level + Math.floor(safeFloor * 0.75) + extraSteps * 2,
      hp: Math.round(e.hp * hpMult * (bossOverride && !e.isBoss ? 1.42 : isBossFloor && isLast ? 1.2 : 1)),
      atk: Math.round(e.atk * atkMult * (isBossFloor && isLast ? 1.15 : 1)),
      def: Math.round(e.def * defMult * (isBossFloor && isLast ? 1.12 : 1)),
      spd: Math.min(250, Math.round(e.spd * (1 + Math.min(0.45, safeFloor * 0.014) + extraSteps * 0.03))),
    };
  });

  const infiniteBackdrop = getInfiniteStageBackdropUrl(safeFloor);

  return {
    ...base,
    id: `${safeFloor}`,
    chapter: 'Infinite Mode',
    name: `Floor ${safeFloor} · ${cleanTitle}`,
    backgroundImage: infiniteBackdrop || base.backgroundImage,
    recommendedPower: Math.round(base.recommendedPower * recMult),
    isBossStage: isBossFloor,
    enemies,
    rewards: {
      exp: Math.round(base.rewards.exp * rewardScale),
      gold: Math.round(base.rewards.gold * rewardScale),
      gems: Math.round(Math.max(15, base.rewards.gems * 0.55) * (1 + extraSteps * 0.1)),
      dropChance: 0, // Infinite Mode never drops Relics
    },
  };
}

export interface RedeemCodeResult {
  ok: boolean;
  message: string;
  rewardsSummary?: string;
  nextSave?: PlayerSaveState;
}

export function redeemGiftCode(save: PlayerSaveState, rawCode: string): RedeemCodeResult {
  const normalized = rawCode.trim().toLowerCase();
  if (!normalized) {
    return { ok: false, message: 'กรุณากรอกโค้ดรางวัลก่อนกดยืนยัน' };
  }

  const redeemed = save.redeemedCodes || [];
  if (redeemed.includes(normalized)) {
    return { ok: false, message: 'โค้ดนี้ถูกใช้งานไปแล้ว' };
  }

  if (normalized === 'pixelrider') {
    const nextHeroes = { ...save.heroes };
    CHARACTERS.forEach((c) => {
      if (isCharLocked(c.id)) return;
      const existing = nextHeroes[c.id];
      nextHeroes[c.id] = {
        ...existing,
        charId: c.id,
        unlocked: true,
        level: 100,
        exp: 0,
        evolution: 5,
        skillLevel: 10,
        awakening: 5,
        shards: Math.max(existing?.shards || 0, 999),
      };
    });

    const grantedItems: EquipmentItem[] = [];
    OBTAINABLE_RELIC_SETS.forEach((setDef) => {
      (['helm', 'weapon', 'armor', 'relic'] as const).forEach((slot) => {
        grantedItems.push(
          generateRelic({
            rarity: 'UR',
            setId: setDef.id,
            slot,
            level: 15,
          })
        );
      });
    });

    const allStageIds = Array.from(new Set([...save.clearedStages, ...STAGES.map((s) => s.id)]));
    const allCrisisCleared: Record<string, ('NORMAL' | 'HARD' | 'EXTREME')[]> = {
      ...(save.crisis?.cleared || {}),
    };
    CRISIS_MISSIONS.forEach((m) => {
      allCrisisCleared[m.id] = ['NORMAL', 'HARD', 'EXTREME'];
    });

    const allBuildings = { ...save.base.buildings };
    (Object.keys(allBuildings) as Array<keyof typeof allBuildings>).forEach((k) => {
      allBuildings[k] = 10;
    });

    const allResearch = { ...save.base.research };
    (Object.keys(allResearch) as Array<keyof typeof allResearch>).forEach((k) => {
      allResearch[k] = 10;
    });

    const hasFullTeam = save.teamIds.every((id) => Boolean(id && nextHeroes[id]?.unlocked));
    const defaultTopTeam: (string | null)[] = sanitizeTeamMutualExclusion(
      hasFullTeam
        ? save.teamIds
        : [CHARACTERS[0]?.id || null, CHARACTERS[1]?.id || null, CHARACTERS[19]?.id || CHARACTERS[2]?.id || null]
    );

    const nextSave: PlayerSaveState = {
      ...save,
      gold: Math.max(save.gold, 9999999),
      gems: Math.max(save.gems, 999999),
      starglitter: Math.max(save.starglitter || 0, 9999),
      expPool: Math.max(save.expPool, 9999999),
      dimensionCoins: Math.max(save.dimensionCoins || 0, 99999),
      raidCoins: Math.max(save.raidCoins || 0, 99999),
      towerMedals: Math.max(save.towerMedals || 0, 99999),
      arenaPoints: Math.max(save.arenaPoints || 0, 99999),
      researchData: Math.max(save.researchData || 0, 99999),
      baseEnergy: Math.max(save.baseEnergy || 0, 9999),
      materials: {
        coreCrystal: Math.max(save.materials.coreCrystal, 9999),
        skillModule: Math.max(save.materials.skillModule, 9999),
        gearAlloy: Math.max(save.materials.gearAlloy, 9999),
        relicRemains: Math.max(save.materials.relicRemains || 0, 9999),
        selfModelingResin: Math.max(save.materials.selfModelingResin || 0, 20),
        formCatalyst: Math.max(save.materials.formCatalyst || 0, 30),
        maximumMightyXGashat: 1,
        hyperMutekiGashat: 1,
      },
      teamIds: defaultTopTeam,
      heroes: nextHeroes,
      inventory: [...grantedItems, ...save.inventory],
      clearedStages: allStageIds,
      totalBattlesWon: Math.max(save.totalBattlesWon || 0, 200),
      commanderExp: Math.max(getEffectiveCommanderExp(save), getTotalCommanderExpForLevel(30)),
      tutorialStep: 'DONE',
      modeTutorials: {
        completedModes: MODE_UNLOCKS.map((m) => m.id),
        activeMode: null,
        phase: 'ALERT_UNLOCK',
        guideStep: 0,
      },
      crisis: {
        cleared: allCrisisCleared,
      },
      tower: {
        ...save.tower,
        highestFloor: 100,
        seasonBestFloor: 100,
      },
      base: {
        ...save.base,
        buildings: allBuildings,
        research: allResearch,
      },
      arena: {
        ...save.arena,
        rating: Math.max(save.arena.rating, 2600),
        unlockedCosmetics: ARENA_COSMETICS.map((c) => c.id),
      },
      redeemedCodes: [...redeemed, normalized],
    };

    return {
      ok: true,
      message: 'รับรางวัลพิเศษสำเร็จ! ปลดล็อกคอนเทนต์ทั้งหมดเรียบร้อยแล้ว',
      rewardsSummary: 'All Riders Lv.100 Max · All Modes · All Gear · Max Currencies',
      nextSave,
    };
  }

  if (normalized === 'riderstart') {
    return {
      ok: true,
      message: 'รับรางวัลโค้ด RIDERSTART สำเร็จ!',
      rewardsSummary: '+600 Gems · +3,000 Gold · +1,500 EXP · +5 Core Crystal',
      nextSave: {
        ...save,
        gems: save.gems + 600,
        gold: save.gold + 3000,
        expPool: save.expPool + 1500,
        materials: {
          ...save.materials,
          coreCrystal: save.materials.coreCrystal + 5,
        },
        redeemedCodes: [...redeemed, normalized],
      },
    };
  }

  if (normalized === 'kamen2026') {
    return {
      ok: true,
      message: 'รับรางวัลโค้ด KAMEN2026 สำเร็จ!',
      rewardsSummary: '+800 Gems · +5,000 Gold · +2,000 EXP · +6 Skill Module · +8 Gear Alloy',
      nextSave: {
        ...save,
        gems: save.gems + 800,
        gold: save.gold + 5000,
        expPool: save.expPool + 2000,
        materials: {
          ...save.materials,
          skillModule: save.materials.skillModule + 6,
          gearAlloy: save.materials.gearAlloy + 8,
        },
        redeemedCodes: [...redeemed, normalized],
      },
    };
  }

  if (normalized === 'evolto') {
    const ssrGear = createEquipmentByRarity('SSR');
    return {
      ok: true,
      message: 'รับรางวัลโค้ด EVOLTO สำเร็จ!',
      rewardsSummary: `+1,200 Gems · +10 Starglitter · ${ssrGear.name} (SSR)`,
      nextSave: {
        ...save,
        gems: save.gems + 1200,
        starglitter: (save.starglitter || 0) + 10,
        inventory: [ssrGear, ...save.inventory],
        redeemedCodes: [...redeemed, normalized],
      },
    };
  }

  return { ok: false, message: 'โค้ดไม่ถูกต้องหรือหมดอายุแล้ว' };
}




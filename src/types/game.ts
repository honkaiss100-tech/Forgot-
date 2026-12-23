import type { MonsterModelId } from '../data/monsterSprites';

export type Rarity = 'R' | 'SR' | 'SSR' | 'UR' | 'SECRET';

export type ElementType =
  | 'Fire'
  | 'Lightning'
  | 'Earth'
  | 'Wind'
  | 'Water'
  | 'Light'
  | 'Shadow'
  | 'Psychic';

export type AnimState = 'IDLE' | 'RUN' | 'ATTACK' | 'SLASH' | 'DASH' | 'SKILL' | 'FINISHER' | 'DAMAGE' | 'VICTORY';

export type SpriteMode = 'FULL_BODY' | 'BATTLE';

export type EquipSlot = 'weapon' | 'armor' | 'helm' | 'relic';

export type RelicSetId =
  | 'kuuga-arcle'
  | 'agito-flame'
  | 'ryuki-dragvisor'
  | 'faiz-smartbrain'
  | 'blade-rouzer'
  | 'hibiki-ongekibou'
  | 'kabuto-zecter'
  | 'deno-dengasher'
  | 'kiva-zanvat'
  | 'decade-booker'
  | 'w-trigger'
  | 'ooo-medajalibur'
  | 'fourze-barizun'
  | 'wizard-swordgun'
  | 'gaim-musou'
  | 'drive-handle'
  | 'ghost-gangun'
  | 'exaid-gashacon'
  | 'build-pandora'
  | 'zio-chronicle'
  | 'geats-desire'
  | 'evolto-blackhole'
  | 'hypermuteki-golden'
  | 'mao-crystal'
  | 'zeroone-rising'
  | 'myth-chronicle'
  | 'zeztz-dream'
  | 'rid-breaker'
  | 'saber-rekka'
  | 'revi-vistamp'
  | 'gavv-gochizo'
  | 'gotchard-alchemy';

export type RelicStatKey =
  | 'HP'
  | 'ATK'
  | 'DEF'
  | 'SPD'
  | 'HP_PCT'
  | 'ATK_PCT'
  | 'DEF_PCT'
  | 'CRIT_RATE'
  | 'CRIT_DMG';

export interface RelicStatRoll {
  key: RelicStatKey;
  value: number;
  rollCount?: number;
}

export interface RelicSetBonusStats {
  atkPct?: number;
  hpPct?: number;
  defPct?: number;
  spdPct?: number;
  critRatePct?: number;
  critDmgPct?: number;
  startEnergy?: number;
  // Balanced 2-piece stats (Anti-Powercreep Guide)
  basicEnergyGainPct?: number;
  counterDmgPct?: number;
  energyRegenEffPct?: number;
  shieldStrengthPct?: number;
  multiHitDmgPct?: number;
  healEffPct?: number;
  regenEffPct?: number;
  debuffedDmgPct?: number;
  lifestealPct?: number;
  bonusApChancePct?: number;
  spdDiffDmgPct?: number;
  effectResPct?: number;
  defPenPct?: number;
  burnDmgPct?: number;
  followUpDmgPct?: number;
  bossDmgCutPct?: number;
}

export interface RelicSetDefinition {
  id: RelicSetId;
  codexNumber?: number;
  tierRarity?: Rarity;
  name: string;
  riderSeries: string;
  weaponSummary?: string;
  iconUrl?: string;
  accentColor: string;
  isSecret?: boolean;
  twoPieceDesc: string;
  fourPieceDesc: string;
  twoPieceBonus: RelicSetBonusStats;
  fourPieceBonus: RelicSetBonusStats;
  pieces: Record<EquipSlot, { name: string; lore: string }>;
}

export type MenuTab = 'HOME' | 'HEROES' | 'TEAM' | 'BATTLE' | 'SUMMON' | 'INVENTORY';

export interface CharacterPalette {
  armorPrimary: string;
  armorSecondary: string;
  armorDark: string;
  trim: string;
  visor: string;
  cape: string;
  aura: string;
  hornStyle: 'twin-gold' | 'crest' | 'crown' | 'halo' | 'blades' | 'hood';
  weaponStyle: 'flame-blade' | 'great-sword' | 'scythe' | 'lance' | 'bow' | 'staff' | 'gauntlets';
}

export interface SkillDefinition {
  name: string;
  description: string;
  multiplier: number; // e.g. 2.5 = 250% ATK
  target: 'SINGLE_ENEMY' | 'ALL_ENEMIES' | 'TEAM_DEF_BUFF' | 'TEAM_ATK_BUFF' | 'TEAM_HEAL' | 'SELF_SHIELD';
  buffPercent?: number;
  buffTurns?: number;
  healPercent?: number;
  energyCost?: number;
  apDelta?: number;
  energyGain?: number;
  enemyDefDownPct?: number;
  enemyDefDownTurns?: number;
  grantsSelfInvincibleTurns?: number;
  teamAtkBuffPercent?: number;
  teamAtkBuffTurns?: number;
  // Structured 31-Rider compendium mechanics
  explicitEffectsOnly?: boolean;
  hits?: number;
  maxTargets?: number;
  ignoreDefPct?: number;
  bonusCritRatePct?: number;
  lifestealPct?: number;
  followUpMult?: number;
  bonusDmgIfDebuffedPct?: number;
  bonusDmgIfBurningPct?: number;
  bonusDmgPerDebuffPct?: number;
  bonusDmgPerTeamShieldPct?: number;
  bonusDmgPerAliveAllyPct?: number;
  spdDiffScaling?: boolean;
  gainStack?: number;
  burnTurns?: number;
  enemySpdDownPct?: number;
  enemyAtkDownPct?: number;
  markVulnPct?: number;
  enemyDebuffTurns?: number;
  silenceTurns?: number;
  dispelEnemyBuffs?: number | 'ALL';
  selfAtkBuffPct?: number;
  selfDefBuffPct?: number;
  selfSpdBuffPct?: number;
  selfCritBuffPct?: number;
  selfBuffTurns?: number;
  selfShieldPct?: number;
  selfShieldChance?: number;
  gaugeGuard?: boolean;
  selfRegenPct?: number;
  selfEnergyRegen?: number;
  selfTauntTurns?: number;
  selfCounterTurns?: number;
  grantSelfExtraLife?: boolean;
  extraTurn?: boolean;
  teamDefBuffPct?: number;
  teamSpdBuffPct?: number;
  teamCritBuffPct?: number;
  teamCritChance?: number;
  teamShieldPct?: number;
  teamDmgCutPct?: number;
  teamReflectPct?: number;
  teamImmunityTurns?: number;
  teamHealPct?: number;
  teamRegenPct?: number;
  regenTurns?: number;
  teamEnergyRegen?: number;
  energyRegenTurns?: number;
  teamEnergyGain?: number;
  randomAllyEnergyGain?: number;
  lowestAllyHealPct?: number;
  lowestAllyRegenPct?: number;
  cleanseLowestAlly?: number;
  cleanseTeamDebuffs?: number | 'ALL';
  reviveAllyHpPct?: number;
  allyCount?: number;
  randomTeamStatBuff?: boolean;
  refreshTeamBuffsTurns?: number;
  spreadBestAllyBuff?: boolean;
  convertShieldToEnergy?: boolean;
  actionAdvanceAllyPct?: number;
  actionAdvanceTeamPct?: number;
  bonusApChance?: number;
  bonusApAmount?: number;
  bonusApRefund?: number;
  idleDropBoost?: boolean;
}

export type RiderRole = 'DPS' | 'Support' | 'Tank';

export interface CharacterDefinition {
  id: string; // e.g. 'PR-001'
  codexIndex: number; // 1..31
  name: string;
  title: string;
  rarity: Rarity;
  element: ElementType;
  role: RiderRole;
  isLimited?: boolean;
  secretExclusive?: boolean;
  preferredPositions?: Array<'Vanguard' | 'Center' | 'Rear'>;
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
  };
  basicSkill: SkillDefinition;
  activeSkill: SkillDefinition;
  ultimateSkill: SkillDefinition;
  passiveSkill?: {
    name: string;
    description: string;
  };
  eidolonNotes?: string[];
  lore: string;
  visualNotes: string;
  palette: CharacterPalette;
}

export interface EquipmentItem {
  uid: string;
  templateId: string;
  name: string;
  slot: EquipSlot;
  rarity: Rarity;
  setId?: RelicSetId;
  level?: number; // 0..15 HSR enhancement
  mainStat?: RelicStatRoll;
  subStats?: RelicStatRoll[];
  isSecret?: boolean;
  isLocked?: boolean;
  isTrash?: boolean;
  atkBonus: number;
  hpBonus: number;
  defBonus: number;
  spdBonus: number;
  equippedToCharId: string | null;
}

export type RiderFormMode = 'BASE' | 'FINAL';

export interface HeroProgress {
  charId: string;
  unlocked: boolean;
  level: number; // 1..100
  exp: number;
  evolution: number; // 0..5
  skillLevel: number; // 1..10
  awakening: number; // 0..5
  shards: number;
  formUnlocked?: boolean;
  activeForm?: RiderFormMode;
  customFullBodyImage?: string;
  customBattleImage?: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  isBoss: boolean;
  spriteId?: MonsterModelId | 'evolto-ultimate' | 'myth-frost-wolf' | 'myth-aurum-lion' | 'myth-crimson-specter';
  level: number;
  element: ElementType;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  skillName: string;
  skillMultiplier: number;
  palette: {
    body: string;
    dark: string;
    accent: string;
    eye: string;
  };
}

export interface StageDefinition {
  id: string;
  chapter: string;
  name: string;
  backgroundImage: string;
  recommendedPower: number;
  isBossStage: boolean;
  enemies: EnemyDefinition[];
  rewards: {
    exp: number;
    gold: number;
    gems: number;
    dropChance: number;
  };
}

export type WishBannerId = 'EVENT_1' | 'EVENT_2' | 'STANDARD' | 'MYTHIC';

export interface GachaRates {
  R: number;
  SR: number;
  SSR: number;
  UR: number;
}

export interface GachaHistoryEntry {
  id: string;
  timestamp: number;
  bannerName: string;
  charId: string;
  charName: string;
  rarity: Rarity;
  isNew: boolean;
  shardsGained: number;
  starglitterGained?: number;
  pityOutcome?: 'WON_50_50' | 'GUARANTEED' | 'LOST_50_50' | 'STANDARD';
}

export type TutorialStep = 'NEED_SUMMON' | 'NEED_TEAM' | 'DONE';

export type GameModeId = 'STORY' | 'DIMENSION' | 'CRISIS' | 'RAID' | 'TOWER' | 'BASE' | 'ARENA' | 'CHESS';

export interface RiderChessProgressState {
  matchesPlayed: number;
  wins: number;
  top4: number;
  bestPlacement: number;
  bestStage: string;
  chessPoints: number;
  threeStarMerges: number;
}

export interface ModeTutorialProgress {
  completedModes: GameModeId[];
  activeMode: GameModeId | null;
  phase: 'ALERT_UNLOCK' | 'GUIDE_INSIDE';
  guideStep: 0 | 1;
}

export type DifficultyTier = 'NORMAL' | 'HARD' | 'EXTREME';

export interface UpgradeMaterials {
  coreCrystal: number;
  skillModule: number;
  gearAlloy: number;
  relicRemains?: number;
  selfModelingResin?: number;
  formCatalyst?: number;
  maximumMightyXGashat?: number;
  hyperMutekiGashat?: number;
}

export type DimensionNodeType = 'COMBAT' | 'ELITE' | 'SHOP' | 'REST' | 'TREASURE' | 'BOSS';

export interface DimensionBlessing {
  id: string;
  name: string;
  rarity: 'R' | 'SR' | 'SSR';
  description: string;
  atkPct?: number;
  hpPct?: number;
  defPct?: number;
  spdPct?: number;
  critPct?: number;
  lifestealPct?: number;
  startEnergy?: number;
}

export interface DimensionMapNode {
  id: string;
  step: number; // 0..4
  lane: number; // 0..2
  type: DimensionNodeType;
  title: string;
  cleared: boolean;
  enemyIds?: string[];
}

export interface DimensionRunState {
  active: boolean;
  difficulty: number; // 1..4
  currentStep: number; // 0..4
  fragments: number;
  hpRatio: number; // 0.1..1
  blessings: string[];
  nodes: DimensionMapNode[];
  pendingBlessingChoices: string[];
  runScore: number;
}

export interface DimensionProgressState {
  weeklyScore: number;
  bestScore: number;
  runsCleared: number;
  activeRun: DimensionRunState | null;
}

export type CrisisCategory = 'TRAINING' | 'MATERIAL' | 'EQUIPMENT' | 'SKILL_TRIAL';

export interface CrisisMissionDefinition {
  id: string;
  category: CrisisCategory;
  code: string;
  name: string;
  description: string;
  backgroundImage: string;
  specialCondition?: string;
  recommendedPower: number;
  enemies: EnemyDefinition[];
  rewards: {
    gold: number;
    exp: number;
    gems: number;
    coreCrystal: number;
    skillModule: number;
    gearAlloy: number;
    equipDropChance: number;
  };
}

export interface CrisisProgressState {
  cleared: Record<string, DifficultyTier[]>;
  autoFarmDate?: string;
  autoFarmUsedToday?: number;
}

export type RaidScheduleType = 'DAILY' | 'WEEKLY' | 'SEASON' | 'COOP_EVENT';

export interface RaidBossDefinition {
  id: string;
  schedule: RaidScheduleType;
  spriteId?: MonsterModelId | 'evolto-ultimate';
  name: string;
  subtitle: string;
  mechanicTitle: string;
  mechanicDesc: string;
  backgroundImage: string;
  element: ElementType;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  skillName: string;
  skillMultiplier: number;
  recommendedPower: number;
}

export interface RaidProgressState {
  dailyBestScore: number;
  weeklyBestScore: number;
  seasonBestScore: number;
  totalDamageDealt: number;
  coopContributionDamage: number;
  claimedCoopMilestones: number[];
  attemptsToday: number;
}

export interface TowerProgressState {
  highestFloor: number; // 0..100
  seasonBestFloor: number;
  claimedMilestones: number[];
}

export type BaseBuildingId =
  | 'commandCenter'
  | 'trainingRoom'
  | 'researchLab'
  | 'workshop'
  | 'energyReactor'
  | 'dispatchCenter';

export type ResearchTechId = 'atkBoost' | 'hpBoost' | 'defBoost' | 'spdBoost';

export interface DispatchAssignment {
  uid: string;
  missionId: string;
  riderIds: string[];
  startedAt: number;
  durationSec: number;
}

export interface BaseProgressState {
  buildings: Record<BaseBuildingId, number>;
  research: Record<ResearchTechId, number>;
  dispatches: DispatchAssignment[];
  lastCollectAt: number;
}

export type ArenaLeague = 'Bronze' | 'Silver' | 'Gold' | 'Diamond' | 'Champion';

export interface ArenaProgressState {
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  defenseTeamIds: (string | null)[];
  unlockedCosmetics: string[];
  equippedCosmeticId: string;
  seasonNumber: number;
}

export type UltimateAudioMode = 'ALWAYS' | 'STAGE_START';
export type BgmTrackMode =
  | 'AUTO'
  | 'ARCADE_MENU'
  | 'ARCADE_BATTLE'
  | 'ARCADE_BOSS'
  | 'THEME_MP3'
  | 'OFF';

export interface SoundSettings {
  masterEnabled: boolean;
  masterVolume: number;
  bgmVolume?: number;
  bgmTrackMode?: BgmTrackMode;
  uiVolume: number;
  sfxVolume: number;
  ultimateVolume: number;
  ultimateAudioMode?: UltimateAudioMode;
}

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';
export type TransitionMode = 'FULL' | 'FAST' | 'OFF';
export type GraphicsFpsCap = 30 | 60;

export interface GraphicsSettings {
  quality: GraphicsQuality;
  fpsCap: GraphicsFpsCap;
  transitionMode: TransitionMode;
  blurAndGlow: boolean;
  screenShake: boolean;
  battleVfx: boolean;
  parallax: boolean;
}

export interface CommanderProfileState {
  avatarCharId: string;
  bannerId: string;
  frameId: string;
  titleId: string;
  bio: string;
  showcaseCharIds: string[];
}

export type HomeThemeId = 'NIGHT_CITY' | 'CYBER_CORE' | 'GOLDEN_DAWN';

export interface HomeCustomizationState {
  featuredRiderId: string | null;
  themeId: HomeThemeId;
}

export interface PlayerSaveState {
  playerName: string;
  profile?: CommanderProfileState;
  homeCustomization?: HomeCustomizationState;
  gold: number;
  gems: number;
  starglitter: number;
  expPool: number;
  dimensionCoins: number;
  raidCoins: number;
  towerMedals: number;
  arenaPoints: number;
  researchData: number;
  baseEnergy: number;
  materials: UpgradeMaterials;
  teamIds: (string | null)[]; // length 3
  heroes: Record<string, HeroProgress>;
  inventory: EquipmentItem[];
  clearedStages: string[];
  selectedStageId: string;
  pityCounter: number;
  urPityCounter: number;
  eventPity5: number;
  eventPity4: number;
  eventGuaranteed5: boolean;
  eventGuaranteed4: boolean;
  standardPity5: number;
  standardPity4: number;
  gachaRates: GachaRates;
  ratesConfirmed: boolean;
  summonHistory: GachaHistoryEntry[];
  lastIdleClaimAt: number;
  soundEnabled: boolean;
  soundSettings?: SoundSettings;
  graphicsSettings?: GraphicsSettings;
  totalBattlesWon: number;
  commanderExp?: number;
  infiniteFloor: number;
  infiniteBestFloor: number;
  redeemedCodes?: string[];
  tutorialStep: TutorialStep;
  modeTutorials?: ModeTutorialProgress;
  dimension: DimensionProgressState;
  crisis: CrisisProgressState;
  raid: RaidProgressState;
  tower: TowerProgressState;
  base: BaseProgressState;
  arena: ArenaProgressState;
  mythicEvent?: MythicEventProgressState;
  riderChess?: RiderChessProgressState;
  patrol?: PatrolFarmingState;
  storyMode?: StoryModeProgressState;
  missions?: MissionsProgressState;
}

export interface PatrolOfflineReport {
  runs: number;
  capsulesUsed: number;
  syncCompletions: number;
  gemsGained: number;
  goldGained: number;
  expGained: number;
  tbExpGained: number;
  coreCrystalGained: number;
  skillModuleGained: number;
  gearAlloyGained: number;
  elapsedSec: number;
}

export interface PatrolFarmingState {
  energyCapsules: number;
  maxEnergyCapsules: number;
  lastCapsuleRegenAt: number;
  syncPct: number;
  syncCompletions: number;
  selectedStageId: string;
  isPatrolling: boolean;
  patrolStartedAt: number | null;
  lastPatrolTickAt: number | null;
  totalPatrolRuns: number;
  totalGemsFarmed: number;
  totalCapsulesUsed: number;
  capsuleExchangesToday: number;
  lastExchangeDate: string;
  pendingOfflineReport?: PatrolOfflineReport | null;
}

export interface MythicEventProgressState {
  tokens: number;
  summonTickets: number;
  clearedStages: Record<string, boolean>;
  summonCount: number;
  stepCounter: number;
  pityCounter: number;
  shopPurchases: Record<string, number>;
  claimedMissions: Record<string, boolean>;
}

export type StoryDifficulty = 'NORMAL' | 'HARD' | 'DARK';

export interface StoryDialogueLine {
  speaker: string;
  role: 'HERO' | 'ALLY' | 'BOSS' | 'NARRATOR';
  text: string;
}

export interface StoryStageReward {
  gold: number;
  exp: number;
  gems: number;
  commanderExp: number;
  coreCrystal?: number;
  skillModule?: number;
  gearAlloy?: number;
  relicRemains?: number;
  formCatalyst?: number;
  relicDropChance?: number;
  relicRarity?: Rarity;
}

export interface StoryStageDefinition {
  id: string;
  episodeId: string;
  index: number; // 0..5
  code: string; // e.g. 1-1
  name: string;
  thSubtitle: string;
  isBoss: boolean;
  isMiniBoss?: boolean;
  xPct: number; // map node horizontal %
  yPct: number; // map node vertical %
  staminaCost: number;
  recommendedPower: number;
  starTurnLimit: number;
  storyIntro: StoryDialogueLine[];
  enemies: EnemyDefinition[];
  firstClearRewards: StoryStageReward;
  repeatRewards: StoryStageReward;
}

export interface StoryEpisodeChest {
  id: string;
  starsRequired: number;
  label: string;
  rewards: {
    gems: number;
    gold: number;
    exp?: number;
    coreCrystal?: number;
    skillModule?: number;
    gearAlloy?: number;
    relicRemains?: number;
    formCatalyst?: number;
    selfModelingResin?: number;
    relicRarity?: Rarity;
  };
}

export interface StoryEpisodeDefinition {
  id: string;
  order: number;
  title: string;
  thTitle: string;
  eraTag: string;
  summary: string;
  backgroundImage: string;
  accentClass: string;
  stages: StoryStageDefinition[];
  chests: StoryEpisodeChest[];
}

export interface StoryModeProgressState {
  stamina: number;
  maxStamina: number;
  lastStaminaRegenAt: number;
  stageStars: Record<string, Partial<Record<StoryDifficulty, 0 | 1 | 2 | 3>>>;
  claimedChests: string[]; // key: `${episodeId}:${difficulty}:${chestId}`
  selectedEpisodeId: string;
  selectedDifficulty: StoryDifficulty;
  dailyRefillsUsed: number;
  lastRefillDate: string;
}

export type MissionCadence = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type MissionMetricKey =
  | 'infinite_wins'
  | 'story_clears'
  | 'crisis_clears'
  | 'tower_clears'
  | 'dimension_steps'
  | 'raid_attempts'
  | 'arena_matches'
  | 'chess_matches'
  | 'base_actions'
  | 'summon_pulls'
  | 'hero_upgrades'
  | 'relic_upgrades';

export interface MissionReward {
  gold?: number;
  gems?: number;
  exp?: number;
  commanderExp?: number;
  coreCrystal?: number;
  skillModule?: number;
  gearAlloy?: number;
  relicRemains?: number;
  formCatalyst?: number;
  selfModelingResin?: number;
  towerMedals?: number;
  dimensionCoins?: number;
  raidCoins?: number;
  arenaPoints?: number;
}

export interface MissionDefinition {
  id: string;
  cadence: MissionCadence;
  title: string;
  description: string;
  metric: MissionMetricKey;
  target: number;
  points: number;
  rewards: MissionReward;
  goToMode?: GameModeId | 'SUMMON' | 'HEROES' | 'INVENTORY' | 'BATTLE';
}

export interface MissionMilestone {
  id: string;
  cadence: MissionCadence;
  pointsRequired: number;
  label: string;
  rewards: MissionReward;
}

export interface MissionsProgressState {
  dayKey: string;
  weekKey: string;
  monthKey: string;
  dailyProgress: Partial<Record<MissionMetricKey, number>>;
  weeklyProgress: Partial<Record<MissionMetricKey, number>>;
  monthlyProgress: Partial<Record<MissionMetricKey, number>>;
  claimedMissionIds: Record<MissionCadence, string[]>;
  claimedMilestoneIds: Record<MissionCadence, string[]>;
}



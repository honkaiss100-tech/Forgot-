import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  FastForward,
  HelpCircle,
  Infinity as InfinityIcon,
  Lock,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { getNextLockedMode } from '../data/modeUnlocks';
import { MYTHIC_EVENT_ASSETS } from '../data/mythicEventData';
import { getDisplayRiderName, getEffectiveSkills, getRiderFormDef } from '../data/riderForms';
import {
  AnimState,
  CharacterDefinition,
  ElementType,
  EnemyDefinition,
  EquipmentItem,
  PlayerSaveState,
  RelicSetId,
  RiderFormMode,
  StageDefinition,
} from '../types/game';
import { buildInfiniteStage, computeHeroStats, computeTeamPower, getCommanderLevel } from '../utils/gameLogic';
import { getInfiniteDistrictLabel } from '../utils/infinityStageBackdrop';
import { ITEM_ICON_CAPSULE, ITEM_ICON_GEM_CLUSTER } from '../utils/patrolFarming';
import { soundFx } from '../utils/soundFx';
import { ArenaBeamFx, ArenaBeamFxProps, PixelImpactVfx, PixelSprite, VfxKind } from './PixelSprite';
import { resolveOooAttackAnim, resolveOooOnHitVfxKind } from './OooImpactVfx';
import { BattleResultSummary, SquadBattleReport, StageResultsScreen } from './StageResultsScreen';
import { isEvoltoBlackHoleBoss } from '../data/evoltoAnimSprites';
import { hasCinematicUltimate, UltimateCutscene } from './UltimateCutscene';
import { EvoltoUltimateCutscene, EvoltoUltimateTargetHero } from './EvoltoUltimateCutscene';
import { PixelExplosionEffect, UltimateTargetEnemy } from './CutsceneEffects';
import { BattleBuffStrip, HeroBuffDetailModal, HeroBuffInspectorTarget } from './BuffIcon';
import { RoleIcon } from './RoleBadge';
import { ElementIcon } from './ElementBadge';
import { computeFinalElementalDamage, getElementalMatchup } from '../utils/elementSystem';
import { UnitBuffVfxOverlay } from './PixelBuffVfx';
import { ArenaAttackTravelVfx, UnitAttackPhaseVfx } from './PixelAttackVfx';
import { getRookieRoadmap } from './StarterGuideModal';
import { BuffIconId, BUFF_MAP, resolveRiderBuffProfile } from '../data/buffSystem';
import {
  EnemyBuffApply,
  EnemyDebuffApply,
  resolveEnemyKit,
} from '../data/enemySkillSystem';
import { extractBuffBurstsFromPopups, resolveUnitVisualBuffs } from '../data/buffVfxSpec';
import {
  AttackVfxPalette,
  AttackVfxType,
  classifyAttackVfxType,
  resolveImpactAttackVfxType,
  resolveRiderAttackPalette,
} from '../data/attackVfxSpec';
import { getCurrentGraphicsSettings } from '../utils/graphicsSettings';
import {
  applyShieldDamageAbsorption,
  buildUnitActiveBuffBadges,
  cleanseTrackers,
  computeTeamAuraSummary,
  countUnitDebuffs,
  dispelTrackers,
  getActiveSkillApCost,
  getBasicSkillApGain,
  getEffectiveUnitSpd,
  INITIAL_BUFF_TRACKERS,
  MAX_TEAM_AP,
  resolveBonusDropPct,
  START_TEAM_AP,
  UnitBuffTrackers,
} from '../utils/combatBuffEngine';
import {
  applyHitDebuffsToTarget,
  applySkillUtilityEffects,
  CombatStatAdapter,
  computeConditionalDamageMult,
  decayExtendedTrackers,
  popupKindToTone,
  reorderUidOrderAdvanceTeam,
} from '../utils/skillEffectResolver';
import {
  applyBattleStartRelicEffects,
  applyOnHitRelicDefenses,
  applyPostActionRelicEffects,
  applyPostHitRelicEffects,
  applyTurnStartRelicEffects,
  createRelicTriggerState,
  has4PcSet,
} from '../utils/relicSetMechanics';

type HeroActionType = 'BASIC' | 'ACTIVE' | 'ULTIMATE' | 'GUARD';

interface BattleUnit extends UnitBuffTrackers {
  uid: string;
  side: 'HERO' | 'ENEMY';
  name: string;
  charDef?: CharacterDefinition;
  enemyDef?: EnemyDefinition;
  formMode?: RiderFormMode;
  customImageUrl?: string;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRatePct?: number;
  critDmgPct?: number;
  relicBonuses?: ReturnType<typeof computeHeroStats>['relicBonuses'];
  relic4PcSets?: RelicSetId[];
  energy: number;
  skillCooldown: number;
  defBuffPercent: number;
  defBuffTurns: number;
  defDebuffPercent: number;
  defDebuffTurns: number;
  atkBuffPercent: number;
  atkBuffTurns: number;
  invincibleTurns: number;
  anim: AnimState;
}

const BATTLE_UNIT_ADAPTER: CombatStatAdapter<BattleUnit> = {
  getAtkBuffPct: (u) => u.atkBuffPercent,
  setAtkBuff: (u, pct, turns) => ({ ...u, atkBuffPercent: pct, atkBuffTurns: turns }),
  getDefBuffPct: (u) => u.defBuffPercent,
  setDefBuff: (u, pct, turns) => ({ ...u, defBuffPercent: pct, defBuffTurns: turns }),
  getDefDebuffPct: (u) => u.defDebuffPercent,
  setDefDebuff: (u, pct, turns) => ({ ...u, defDebuffPercent: pct, defDebuffTurns: turns }),
};

function getEnemyTeamAuraTotals(units: BattleUnit[]): {
  accelAuraSpdPct: number;
  defensiveWardPct: number;
  cutHeroHealPct: number;
} {
  let accelAuraSpdPct = 0;
  let defensiveWardPct = 0;
  let cutHeroHealPct = 0;
  units.forEach((u) => {
    if (u.side !== 'ENEMY' || u.hp <= 0 || !u.enemyDef) return;
    const p = resolveEnemyKit(u.enemyDef).passive;
    if (p.accelAuraSpdPct) accelAuraSpdPct = Math.max(accelAuraSpdPct, p.accelAuraSpdPct);
    if (p.defensiveWardPct) defensiveWardPct = Math.max(defensiveWardPct, p.defensiveWardPct);
    if (p.cutHeroHealPct) cutHeroHealPct = Math.max(cutHeroHealPct, p.cutHeroHealPct);
  });
  return {
    accelAuraSpdPct: Math.min(25, accelAuraSpdPct),
    defensiveWardPct: Math.min(30, defensiveWardPct),
    cutHeroHealPct: Math.min(50, cutHeroHealPct),
  };
}

function getLiveUnitSpd(unit: BattleUnit, allUnits: BattleUnit[]): number {
  const base = getEffectiveUnitSpd(unit);
  if (unit.side === 'ENEMY') {
    const aura = getEnemyTeamAuraTotals(allUnits);
    if (aura.accelAuraSpdPct > 0) {
      return Math.round(base * (1 + aura.accelAuraSpdPct / 100));
    }
  }
  return base;
}

function getHeroHealMultiplier(hero: BattleUnit, allUnits: BattleUnit[]): number {
  const blockPct = hero.healBlockTurns > 0 ? hero.healBlockPct : 0;
  const enemyCutPct = getEnemyTeamAuraTotals(allUnits).cutHeroHealPct;
  const totalCut = Math.min(75, Math.max(blockPct, enemyCutPct));
  return Math.max(0.25, 1 - totalCut / 100);
}

function applyEnemyBuffEntry(target: BattleUnit, buff: EnemyBuffApply): { next: BattleUnit; tag: string } {
  const next = { ...target };
  const pct = buff.valuePct ?? 20;
  const turns = Math.max(1, buff.turns || 2);
  let tag = '';
  switch (buff.buffId) {
    case 'ATK_UP':
    case 'BLAZE_AURA':
    case 'RIDER_POWER_UP':
      next.atkBuffPercent = Math.max(next.atkBuffPercent, pct);
      next.atkBuffTurns = Math.max(next.atkBuffTurns, turns);
      tag = `ATK+${pct}%`;
      break;
    case 'DEF_UP':
    case 'DEFENSIVE_WARD':
    case 'RIDER_FIELD':
      next.defBuffPercent = Math.max(next.defBuffPercent, pct);
      next.defBuffTurns = Math.max(next.defBuffTurns, turns);
      tag = `DEF+${pct}%`;
      break;
    case 'SPEED_UP':
    case 'ACCEL_AURA':
      next.spdBuffPct = Math.max(next.spdBuffPct, pct);
      next.spdBuffTurns = Math.max(next.spdBuffTurns, turns);
      tag = `SPD+${pct}%`;
      break;
    case 'RIDER_SHIELD':
    case 'ENERGY_BARRIER':
    case 'CYBER_BUBBLE':
    case 'GAUGE_GUARD': {
      const amt = Math.round(next.maxHp * (pct / 100));
      next.shieldHp = Math.min(Math.round(next.maxHp * 0.65), Math.max(next.shieldHp, amt));
      next.maxShieldHp = Math.max(next.maxShieldHp, next.shieldHp);
      if (buff.buffId === 'GAUGE_GUARD') next.gaugeGuard = true;
      tag = `SHD+${amt}`;
      break;
    }
    case 'HP_REGEN':
    case 'RECOVERY_AURA':
    case 'NANO_REPAIR':
      next.regenPct = Math.max(next.regenPct, pct);
      next.regenTurns = Math.max(next.regenTurns, turns);
      tag = `REGEN+${pct}%`;
      break;
    case 'ENERGY_REGEN':
      next.energyRegenAmt = Math.max(next.energyRegenAmt, pct);
      next.energyRegenTurns = Math.max(next.energyRegenTurns, turns);
      tag = `EN+${pct}/T`;
      break;
    default:
      next.atkBuffPercent = Math.max(next.atkBuffPercent, pct);
      next.atkBuffTurns = Math.max(next.atkBuffTurns, turns);
      tag = `${BUFF_MAP[buff.buffId]?.shortTag || 'BUFF'}`;
      break;
  }
  return { next, tag };
}

function applyEnemyDebuffsToHero(
  hero: BattleUnit,
  debuffs?: EnemyDebuffApply[]
): { next: BattleUnit; tags: string[]; blocked: boolean } {
  if (!debuffs || debuffs.length === 0) return { next: hero, tags: [], blocked: false };
  if (hero.invincibleTurns > 0) return { next: hero, tags: [], blocked: true };
  if (hero.immunityTurns > 0) return { next: hero, tags: ['IMMUNE'], blocked: true };
  const next = { ...hero };
  const tags: string[] = [];
  for (const d of debuffs) {
    const chance = d.chancePct ?? 100;
    if (chance < 100 && Math.random() * 100 >= chance) continue;
    const val = d.valuePct ?? 20;
    const turns = Math.max(1, d.turns);
    switch (d.kind) {
      case 'ATK_DOWN':
        next.atkDebuffPct = Math.max(next.atkDebuffPct, val);
        next.atkDebuffTurns = Math.max(next.atkDebuffTurns, turns);
        tags.push(`ATK-${val}%`);
        break;
      case 'DEF_DOWN':
        next.defDebuffPercent = Math.max(next.defDebuffPercent, val);
        next.defDebuffTurns = Math.max(next.defDebuffTurns, turns);
        tags.push(`DEF-${val}%`);
        break;
      case 'SPD_DOWN':
        next.spdDebuffPct = Math.max(next.spdDebuffPct, val);
        next.spdDebuffTurns = Math.max(next.spdDebuffTurns, turns);
        tags.push(`SPD-${val}%`);
        break;
      case 'ACC_DOWN':
        next.accDebuffPct = Math.max(next.accDebuffPct, val);
        next.accDebuffTurns = Math.max(next.accDebuffTurns, turns);
        tags.push(`ACC-${val}%`);
        break;
      case 'BLEED':
        next.bleedTurns = Math.max(next.bleedTurns, turns);
        tags.push('BLEED');
        break;
      case 'POISON':
        next.poisonTurns = Math.max(next.poisonTurns, turns);
        tags.push('POISON');
        break;
      case 'BURN':
        next.burnTurns = Math.max(next.burnTurns, turns);
        tags.push('BURN');
        break;
      case 'HEAL_BLOCK':
        next.healBlockPct = Math.max(next.healBlockPct, val);
        next.healBlockTurns = Math.max(next.healBlockTurns, turns);
        tags.push(`HEAL-${val}%`);
        break;
      case 'MARK_VULN':
        next.vulnPct = Math.max(next.vulnPct, val);
        next.vulnTurns = Math.max(next.vulnTurns, turns);
        tags.push(`MARK+${val}%`);
        break;
      case 'FREEZE':
        next.freezeTurns = Math.max(next.freezeTurns, turns);
        tags.push('PAUSE');
        break;
      case 'GAUGE_DRAIN':
        next.energy = Math.max(0, next.energy - val);
        tags.push(`-${val} EN`);
        break;
      case 'SILENCE_BUFF':
        next.silenceTurns = Math.max(next.silenceTurns, turns);
        tags.push('SILENCE');
        break;
    }
  }
  return { next, tags, blocked: false };
}

function skillHasAnyDebuffOrDispel(skill: {
  dispelEnemyBuffs?: number | 'ALL';
  burnTurns?: number;
  enemyDefDownPct?: number;
  enemySpdDownPct?: number;
  enemyAtkDownPct?: number;
  markVulnPct?: number;
  silenceTurns?: number;
}): boolean {
  return Boolean(
    skill.dispelEnemyBuffs ||
      skill.burnTurns ||
      skill.enemyDefDownPct ||
      skill.enemySpdDownPct ||
      skill.enemyAtkDownPct ||
      skill.markVulnPct ||
      skill.silenceTurns
  );
}

interface FloatingPopup {
  id: string;
  unitUid: string;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'buff';
}

interface ActiveVfx {
  id: string;
  unitUid: string;
  kind: VfxKind;
}

interface ActiveBeam {
  id: string;
  direction: 'HERO_TO_ENEMY' | 'ENEMY_TO_HERO';
  tone: ArenaBeamFxProps['tone'];
}

function getElementVfxKind(element: ElementType, isCrit = false): VfxKind {
  if (isCrit) return 'CRIT_BURST';
  if (element === 'Fire') return 'FLAME';
  if (element === 'Shadow') return 'VOID';
  if (element === 'Lightning' || element === 'Water' || element === 'Wind') return 'LIGHTNING';
  return 'SLASH';
}

function getElementBeamTone(element: ElementType): ArenaBeamFxProps['tone'] {
  if (element === 'Fire') return 'crimson';
  if (element === 'Shadow' || element === 'Psychic') return 'violet';
  if (element === 'Lightning' || element === 'Water' || element === 'Wind') return 'cyan';
  return 'amber';
}

interface SkillCutIn {
  id: string;
  char: CharacterDefinition;
  formMode?: RiderFormMode;
  customImageUrl?: string;
  skillName: string;
  subtitle: string;
  isUltimate: boolean;
}

interface BattleViewProps {
  save: PlayerSaveState;
  isOverlayOpen: boolean;
  isBackgroundMode?: boolean;
  onBattleVictory: (payload: {
    stageId: string;
    floorNumber: number;
    exp: number;
    gold: number;
    gems: number;
    droppedItem: EquipmentItem | null;
  }) => void;
  onInfiniteDefeat: (failedFloor: number) => void;
  onGoToTeam: () => void;
  onGoToHeroes?: () => void;
  onGoToSummon: () => void;
  onGoToModes?: () => void;
  onAutoAssignTeam: () => void;
  onToggleHeroForm?: (charId: string, forceMode?: RiderFormMode) => void;
  onOpenMore: () => void;
  onOpenEvent?: () => void;
  onOpenGuide?: () => void;
  onTransitionToStage?: (subtitle: string, applyStage: () => void) => void;
  patrolSummary?: {
    energyCapsules: number;
    maxEnergyCapsules: number;
    syncPct: number;
    isPatrolling: boolean;
  };
  onOpenPatrol?: () => void;
}

export const BattleView: React.FC<BattleViewProps> = ({
  save,
  isOverlayOpen,
  isBackgroundMode = false,
  onBattleVictory,
  onInfiniteDefeat,
  onGoToTeam,
  onGoToHeroes,
  onGoToSummon,
  onGoToModes,
  onAutoAssignTeam,
  onToggleHeroForm,
  onOpenMore,
  onOpenEvent,
  onOpenGuide,
  onTransitionToStage,
  patrolSummary,
  onOpenPatrol,
}) => {
  const [playingFloor, setPlayingFloor] = useState<number>(() => Math.max(1, save.infiniteFloor || 1));
  const stage = useMemo(() => buildInfiniteStage(playingFloor), [playingFloor]);
  const nextStage = useMemo(() => buildInfiniteStage(playingFloor + 1), [playingFloor]);
  const [autoBattle, setAutoBattle] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [battleState, setBattleState] = useState<'FIGHTING' | 'VICTORY' | 'DEFEAT'>('FIGHTING');
  const [units, setUnits] = useState<BattleUnit[]>([]);
  const [turnOrder, setTurnOrder] = useState<string[]>([]);
  const [activeTurnIdx, setActiveTurnIdx] = useState(0);
  const [roundNum, setRoundNum] = useState(1);
  const [waitingManualHeroUid, setWaitingManualHeroUid] = useState<string | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [vfxList, setVfxList] = useState<ActiveVfx[]>([]);
  const [beamFx, setBeamFx] = useState<ActiveBeam | null>(null);
  const [arenaAttackFx, setArenaAttackFx] = useState<{
    id: string;
    kind: AttackVfxType;
    palette: AttackVfxPalette;
    direction: 'HERO_TO_ENEMY' | 'ENEMY_TO_HERO';
  } | null>(null);
  const [attackPhaseFx, setAttackPhaseFx] = useState<
    Array<{
      id: string;
      unitUid: string;
      kind: AttackVfxType;
      palette: AttackVfxPalette;
      mode: 'START' | 'IMPACT_END';
      flipX?: boolean;
    }>
  >([]);
  const [arenaShake, setArenaShake] = useState(false);
  const [arenaFlash, setArenaFlash] = useState<'amber' | 'crimson' | 'violet' | null>(null);
  const [cutIn, setCutIn] = useState<SkillCutIn | null>(null);
  const [battleExplosions, setBattleExplosions] = useState<
    {
      id: string;
      unitUid: string;
      variant: 'BASE' | 'MUTEKI' | 'ZEZTZ';
      accentPrimary?: string;
      accentSecondary?: string;
    }[]
  >([]);
  const [ultimateCutscene, setUltimateCutscene] = useState<{
    charDef: CharacterDefinition;
    formMode: RiderFormMode;
    customImageUrl?: string;
    skillName: string;
    targetEnemies?: UltimateTargetEnemy[];
    targetUids?: string[];
    allowAudio?: boolean;
    onDone: () => void;
  } | null>(null);
  const [evoltoCutscene, setEvoltoCutscene] = useState<{
    bossName: string;
    skillName: string;
    enemyDef: EnemyDefinition;
    targetHeroes: EvoltoUltimateTargetHero[];
    onDone: () => void;
  } | null>(null);
  const evoltoUltShownRef = useRef(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [showStatsDrawer, setShowStatsDrawer] = useState(false);
  const [teamAp, setTeamAp] = useState(START_TEAM_AP);
  const [resultSummary, setResultSummary] = useState<BattleResultSummary | null>(null);
  const [autoNextEnabled, setAutoNextEnabled] = useState(true);
  const [autoAdvanceSec, setAutoAdvanceSec] = useState<number | null>(null);
  const [advancingWave, setAdvancingWave] = useState(false);
  const [waveClearBanner, setWaveClearBanner] = useState<string | null>(null);
  const [inspectBuffTarget, setInspectBuffTarget] = useState<{ uid: string; focusBuffId?: BuffIconId } | null>(null);
  const [dismissedHintId, setDismissedHintId] = useState<string | null>(null);
  const rookieRoadmap = useMemo(() => getRookieRoadmap(save), [save]);

  const unitsRef = useRef<BattleUnit[]>([]);
  const turnOrderRef = useRef<string[]>([]);
  const battleStateRef = useRef(battleState);
  const autoBattleRef = useRef(autoBattle);
  const isPausedRef = useRef(isPaused);
  const isOverlayRef = useRef(isOverlayOpen);
  const isBackgroundRef = useRef(isBackgroundMode);
  const speedRef = useRef(speedMult);
  const teamApRef = useRef(START_TEAM_AP);
  const timerRef = useRef<number | null>(null);
  const waveAdvanceTimerRef = useRef<number | null>(null);
  const turnCursorRef = useRef<{ idx: number; round: number }>({ idx: 0, round: 1 });
  const pendingBonusTurnUidRef = useRef<string | null>(null);
  const relicTriggerRef = useRef(createRelicTriggerState());
  const manualAdvanceRef = useRef<(() => void) | null>(null);
  const dropBoostActiveRef = useRef(false);
  const heroDamageRef = useRef<Record<string, number>>({});
  const heroHealRef = useRef<Record<string, number>>({});
  const battleStartMsRef = useRef<number>(Date.now());
  const autoNextEnabledRef = useRef(autoNextEnabled);
  const latestSaveRef = useRef(save);
  const onBattleVictoryRef = useRef(onBattleVictory);
  const onInfiniteDefeatRef = useRef(onInfiniteDefeat);
  const onTransitionToStageRef = useRef(onTransitionToStage);
  const ultAudioUsedInStageRef = useRef(false);
  const oooHitCountRef = useRef<Record<string, number>>({});

  battleStateRef.current = battleState;
  autoBattleRef.current = autoBattle;
  isPausedRef.current = isPaused;
  isOverlayRef.current = isOverlayOpen;
  isBackgroundRef.current = isBackgroundMode;
  speedRef.current = speedMult;
  autoNextEnabledRef.current = autoNextEnabled;
  latestSaveRef.current = save;
  onBattleVictoryRef.current = onBattleVictory;
  onInfiniteDefeatRef.current = onInfiniteDefeat;
  onTransitionToStageRef.current = onTransitionToStage;

  const updateTeamAp = useCallback((nextVal: number) => {
    const clamped = Math.max(0, Math.min(MAX_TEAM_AP, nextVal));
    teamApRef.current = clamped;
    setTeamAp(clamped);
  }, []);

  const teamPower = computeTeamPower(save);

  const pushLog = useCallback((msg: string) => {
    setLogs((prev) => [msg, ...prev].slice(0, 40));
  }, []);

  const spawnPopup = useCallback((unitUid: string, text: string, tone: FloatingPopup['tone']) => {
    const id = `pop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPopups((prev) => [...prev, { id, unitUid, text, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 900);
  }, []);

  const spawnVfx = useCallback((unitUid: string, kind: ActiveVfx['kind']) => {
    const id = `vfx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setVfxList((prev) => [...prev, { id, unitUid, kind }]);
    window.setTimeout(() => {
      setVfxList((prev) => prev.filter((v) => v.id !== id));
    }, 560);
  }, []);

  const spawnBattleExplosion = useCallback(
    (
      unitUid: string,
      variant: 'BASE' | 'MUTEKI' | 'ZEZTZ',
      accentPrimary?: string,
      accentSecondary?: string
    ) => {
      const id = `bexp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setBattleExplosions((prev) => [...prev, { id, unitUid, variant, accentPrimary, accentSecondary }]);
      window.setTimeout(() => {
        setBattleExplosions((prev) => prev.filter((e) => e.id !== id));
      }, 1150);
    },
    []
  );

  const spawnAttackPhase = useCallback(
    (
      unitUid: string,
      kind: AttackVfxType,
      palette: AttackVfxPalette,
      mode: 'START' | 'IMPACT_END',
      flipX = false
    ) => {
      if (!getCurrentGraphicsSettings().battleVfx) return;
      const id = `atk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setAttackPhaseFx((prev) => [...prev.slice(-14), { id, unitUid, kind, palette, mode, flipX }]);
      const ttl =
        mode === 'START'
          ? Math.max(160, Math.round(250 / speedRef.current))
          : Math.max(380, Math.round(580 / speedRef.current));
      window.setTimeout(() => {
        setAttackPhaseFx((prev) => prev.filter((e) => e.id !== id));
      }, ttl);
    },
    []
  );

  const spawnArenaAttack = useCallback(
    (kind: AttackVfxType, palette: AttackVfxPalette, direction: 'HERO_TO_ENEMY' | 'ENEMY_TO_HERO') => {
      if (!getCurrentGraphicsSettings().battleVfx) return;
      const id = `aatk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setArenaAttackFx({ id, kind, palette, direction });
      const ttl = Math.max(220, Math.round(330 / speedRef.current));
      window.setTimeout(() => {
        setArenaAttackFx((prev) => (prev?.id === id ? null : prev));
      }, ttl);
    },
    []
  );

  const triggerArenaImpact = useCallback(
    (opts: {
      shake?: boolean;
      flash?: 'amber' | 'crimson' | 'violet';
      beam?: { direction: 'HERO_TO_ENEMY' | 'ENEMY_TO_HERO'; tone: ArenaBeamFxProps['tone'] };
    }) => {
      if (opts.shake) {
        setArenaShake(false);
        window.requestAnimationFrame(() => setArenaShake(true));
        window.setTimeout(() => setArenaShake(false), 380);
      }
      if (opts.flash) {
        setArenaFlash(opts.flash);
        window.setTimeout(() => setArenaFlash(null), 320);
      }
      if (opts.beam) {
        const id = `beam-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        setBeamFx({ id, ...opts.beam });
        window.setTimeout(() => {
          setBeamFx((prev) => (prev?.id === id ? null : prev));
        }, 400);
      }
    },
    []
  );

  const triggerCutIn = useCallback(
    (
      char: CharacterDefinition,
      customImageUrl: string | undefined,
      skillName: string,
      subtitle: string,
      isUltimate: boolean,
      formMode: RiderFormMode = 'BASE'
    ) => {
      const id = `cut-${Date.now()}`;
      setCutIn({ id, char, formMode, customImageUrl, skillName, subtitle, isUltimate });
      window.setTimeout(() => {
        setCutIn((prev) => (prev?.id === id ? null : prev));
      }, 1050);
    },
    []
  );

  const prepKey = useMemo(() => {
    const teamDigest = save.teamIds
      .map((id) => {
        if (!id) return '';
        const h = save.heroes[id];
        return h ? `${id}:${h.unlocked ? 1 : 0}:${h.level}:${h.evolution}:${h.awakening}:${h.skillLevel}` : id;
      })
      .join('|');
    const gearDigest = save.inventory
      .filter((i) => i.equippedToCharId)
      .map((i) => `${i.uid}@${i.level}@${i.equippedToCharId}`)
      .join(',');
    return `${teamDigest}::${gearDigest}`;
  }, [save.heroes, save.inventory, save.teamIds]);

  const buildInitialUnits = useCallback(
    (targetStage: StageDefinition): BattleUnit[] => {
      const currentSave = latestSaveRef.current;
      const heroes: BattleUnit[] = [];
      currentSave.teamIds.forEach((charId, idx) => {
        if (!charId) return;
        const char = CHARACTER_MAP[charId];
        const prog = currentSave.heroes[charId];
        if (!char || !prog || !prog.unlocked) return;
        const formMode: RiderFormMode = prog.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
        const isMuteki = char.id === 'PR-020M';
        const stats = computeHeroStats(char, prog, currentSave.inventory, currentSave.base?.research);
        const profile = resolveRiderBuffProfile(char, formMode);
        const ironDefMult = profile.passive === 'IRON_BODY' ? 1.1 : 1;
        const masteryCritAdd = profile.passive === 'TACTICAL_MASTERY' ? 10 : 0;
        heroes.push({
          uid: `hero-${char.id}-${idx}`,
          side: 'HERO',
          name: getDisplayRiderName(char, formMode),
          charDef: char,
          formMode,
          customImageUrl: prog.customBattleImage,
          maxHp: stats.hp,
          hp: stats.hp,
          atk: stats.atk,
          def: Math.round(stats.def * ironDefMult),
          spd: stats.spd,
          critRatePct: (stats.critRatePct ?? 15) + masteryCritAdd,
          critDmgPct: stats.critDmgPct,
          relicBonuses: stats.relicBonuses,
          relic4PcSets: stats.activeFourPieceSetIds,
          energy: Math.min(
            100,
            (char.id === 'PR-L01' || isMuteki ? 50 : 40) + (stats.startEnergyBonus || 0)
          ),
          skillCooldown: 0,
          defBuffPercent: 0,
          defBuffTurns: 0,
          defDebuffPercent: 0,
          defDebuffTurns: 0,
          atkBuffPercent: 0,
          atkBuffTurns: 0,
          invincibleTurns: isMuteki ? 1 : 0,
          ...INITIAL_BUFF_TRACKERS,
          anim: 'IDLE',
        });
      });

      const enemies: BattleUnit[] = targetStage.enemies.map((e, idx) => {
        const kit = resolveEnemyKit(e);
        const startShield = kit.passive.startShieldPct
          ? Math.round(e.hp * (kit.passive.startShieldPct / 100))
          : 0;
        const startEn =
          e.spriteId === 'evolto-ultimate' ? 55 : e.isBoss ? 25 : 0;
        return {
          uid: `enemy-${e.id}-${idx}`,
          side: 'ENEMY',
          name: e.name,
          enemyDef: e,
          maxHp: e.hp,
          hp: e.hp,
          atk: e.atk,
          def: e.def,
          spd: e.spd,
          energy: startEn,
          skillCooldown: kit.active ? 1 : 99,
          defBuffPercent: 0,
          defBuffTurns: 0,
          defDebuffPercent: 0,
          defDebuffTurns: 0,
          atkBuffPercent: 0,
          atkBuffTurns: 0,
          invincibleTurns: 0,
          ...INITIAL_BUFF_TRACKERS,
          shieldHp: startShield,
          maxShieldHp: startShield,
          gaugeGuard: Boolean(kit.passive.startGaugeGuard),
          energyRegenAmt: kit.passive.startEnergyRegen || 0,
          energyRegenTurns: kit.passive.startEnergyRegen ? 99 : 0,
          immunityTurns: kit.passive.debuffImmunity ? 99 : 0,
          reflectPct: kit.passive.startReflectPct || 0,
          reflectTurns: kit.passive.startReflectTurns || 0,
          revivePctOverride:
            kit.passive.extraLifeRevivePct ?? kit.passive.fullRecoveryRevivePct,
          anim: 'IDLE',
        };
      });

      return [...heroes, ...enemies];
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prepKey]
  );

  const unitAnimTimerRef = useRef<Record<string, number>>({});

  const setUnitAnim = useCallback((uid: string, anim: AnimState, durationMs = 540) => {
    if (unitAnimTimerRef.current[uid]) {
      window.clearTimeout(unitAnimTimerRef.current[uid]);
      delete unitAnimTimerRef.current[uid];
    }
    unitsRef.current = unitsRef.current.map((u) => (u.uid === uid ? { ...u, anim } : u));
    setUnits([...unitsRef.current]);
    if (anim !== 'VICTORY' && anim !== 'IDLE') {
      unitAnimTimerRef.current[uid] = window.setTimeout(() => {
        delete unitAnimTimerRef.current[uid];
        if (battleStateRef.current !== 'FIGHTING') return;
        unitsRef.current = unitsRef.current.map((u) => (u.uid === uid && u.hp > 0 ? { ...u, anim: 'IDLE' } : u));
        setUnits([...unitsRef.current]);
      }, durationMs);
    }
  }, []);

  const finishBattle = useCallback(
    (outcome: 'VICTORY' | 'DEFEAT') => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      pendingBonusTurnUidRef.current = null;
      manualAdvanceRef.current = null;
      setWaitingManualHeroUid(null);

      const currentHeroes = unitsRef.current.filter((u) => u.side === 'HERO');
      const totalDamageDealt = currentHeroes.reduce((sum, h) => sum + (heroDamageRef.current[h.uid] || 0), 0);
      const topDamage = Math.max(0, ...currentHeroes.map((h) => heroDamageRef.current[h.uid] || 0));
      let mvpAssigned = false;

      const squadReports: SquadBattleReport[] = currentHeroes.map((h) => {
        const dmg = heroDamageRef.current[h.uid] || 0;
        const heal = heroHealRef.current[h.uid] || 0;
        const isMvp = outcome === 'VICTORY' && topDamage > 0 && dmg === topDamage && !mvpAssigned;
        if (isMvp) mvpAssigned = true;
        return {
          uid: h.uid,
          name: h.name,
          charDef: h.charDef,
          formMode: h.formMode,
          level: h.charDef ? latestSaveRef.current.heroes[h.charDef.id]?.level || 1 : 1,
          customImageUrl: h.customImageUrl,
          hp: h.hp,
          maxHp: h.maxHp,
          damageDealt: dmg,
          healingDone: heal,
          isMvp,
        };
      });

      const wavesCleared = Math.max(1, turnCursorRef.current.round);
      const elapsedSec = Math.max(1, Math.round((Date.now() - battleStartMsRef.current) / 1000));
      const allSurvived = currentHeroes.length > 0 && currentHeroes.every((h) => h.hp > 0);
      const totalHpRatio =
        currentHeroes.reduce((s, h) => s + h.hp, 0) /
        Math.max(1, currentHeroes.reduce((s, h) => s + h.maxHp, 0));

      const bestFloorAfter = Math.max(latestSaveRef.current.infiniteBestFloor || 0, playingFloor);

      if (outcome === 'VICTORY') {
        if (!isBackgroundRef.current) soundFx.victory();
        unitsRef.current = unitsRef.current.map((u) =>
          u.side === 'HERO' && u.hp > 0 ? { ...u, anim: 'VICTORY' } : u
        );
        setUnits([...unitsRef.current]);

        const stars: 1 | 2 | 3 =
          allSurvived && (wavesCleared <= 6 || totalHpRatio >= 0.55)
            ? 3
            : allSurvived || totalHpRatio >= 0.5
              ? 2
              : 1;
        const rank: 'S' | 'A' | 'B' = stars === 3 ? 'S' : stars === 2 ? 'A' : 'B';

        // Infinite Mode does not drop Relics; apply RIDER_LUCK / drop boost bonus to Gold
        const droppedItem: EquipmentItem | null = null;
        const bonusDropPct = resolveBonusDropPct(
          currentHeroes.map((h) => ({ alive: h.hp > 0, charDef: h.charDef, formMode: h.formMode })),
          dropBoostActiveRef.current
        );
        const finalGold = Math.round(stage.rewards.gold * (1 + bonusDropPct / 100));

        setBattleState('VICTORY');
        onBattleVictoryRef.current({
          stageId: stage.id,
          floorNumber: playingFloor,
          exp: stage.rewards.exp,
          gold: finalGold,
          gems: stage.rewards.gems,
          droppedItem,
        });
        pushLog(
          `Floor ${playingFloor} Clear! +${stage.rewards.exp} EXP · +${finalGold} Gold${
            bonusDropPct > 0 ? ` (Luck +${bonusDropPct}%)` : ''
          }`
        );

        const transitionFn = onTransitionToStageRef.current;
        if (autoNextEnabledRef.current && transitionFn) {
          setAdvancingWave(true);
          setWaveClearBanner(
            `FLOOR ${playingFloor} CLEAR! +${stage.rewards.exp} EXP · +${finalGold} GOLD`
          );
          if (waveAdvanceTimerRef.current) {
            window.clearTimeout(waveAdvanceTimerRef.current);
          }
          const targetFloor = playingFloor + 1;
          const targetStage = buildInfiniteStage(targetFloor);
          const district = getInfiniteDistrictLabel(targetFloor);
          waveAdvanceTimerRef.current = window.setTimeout(() => {
            waveAdvanceTimerRef.current = null;
            setWaveClearBanner(null);
            transitionFn(`FLOOR ${targetFloor} · ${district} · ${targetStage.name}`, () => {
              setAdvancingWave(false);
              setPlayingFloor(targetFloor);
            });
          }, 560);
        } else {
          setResultSummary({
            outcome: 'VICTORY',
            stage,
            floorNumber: playingFloor,
            bestFloor: bestFloorAfter,
            stars,
            rank,
            wavesCleared,
            elapsedSec,
            totalDamageDealt,
            expGained: stage.rewards.exp,
            goldGained: finalGold,
            gemsGained: stage.rewards.gems,
            droppedItem,
            squadReports,
          });
          setAutoAdvanceSec(autoNextEnabledRef.current ? 3 : null);
        }
      } else {
        if (!isBackgroundRef.current) soundFx.defeat();
        setResultSummary({
          outcome: 'DEFEAT',
          stage,
          floorNumber: playingFloor,
          bestFloor: bestFloorAfter,
          stars: 0,
          rank: 'F',
          wavesCleared,
          elapsedSec,
          totalDamageDealt,
          expGained: 0,
          goldGained: 0,
          gemsGained: 0,
          droppedItem: null,
          squadReports,
        });
        setBattleState('DEFEAT');
        setAutoAdvanceSec(autoNextEnabledRef.current ? 5 : null);
        onInfiniteDefeatRef.current(playingFloor);
        pushLog(`สิ้นสุด Infinite Mode ที่ Floor ${playingFloor} · กำลังกลับไปเริ่มใหม่ที่ Floor 1`);
      }
    },
    [playingFloor, pushLog, stage]
  );

  const executeHeroAction = useCallback(
    (actorUid: string, requestedAction: HeroActionType, nextTurnCallback: () => void) => {
      const currentUnits = [...unitsRef.current];
      const actorIdx = currentUnits.findIndex((u) => u.uid === actorUid);
      if (actorIdx === -1 || currentUnits[actorIdx].hp <= 0 || !currentUnits[actorIdx].charDef) {
        nextTurnCallback();
        return;
      }

      let actor = { ...currentUnits[actorIdx] };
      const charDef = actor.charDef!;
      const enemiesAlive = currentUnits.filter((u) => u.side === 'ENEMY' && u.hp > 0);
      if (enemiesAlive.length === 0) {
        finishBattle('VICTORY');
        return;
      }

      const effSkills = getEffectiveSkills(charDef, actor.formMode || 'BASE');
      const activeApCost = getActiveSkillApCost(effSkills.activeSkill);
      const isSilenced = actor.silenceTurns > 0;

      let actionType: HeroActionType = requestedAction;
      if (isSilenced && (actionType === 'ACTIVE' || actionType === 'ULTIMATE')) {
        actionType = 'BASIC';
        spawnPopup(actor.uid, 'SILENCED', 'damage');
      }
      if (actionType === 'ACTIVE' && teamApRef.current < activeApCost) {
        actionType = 'BASIC';
      }

      // Start-of-turn Freeze / Cronus PAUSE check
      if (actor.freezeTurns > 0) {
        actor = decayExtendedTrackers(actor);
        if (actor.defBuffTurns > 0) {
          actor.defBuffTurns -= 1;
          if (actor.defBuffTurns === 0) actor.defBuffPercent = 0;
        }
        if (actor.atkBuffTurns > 0) {
          actor.atkBuffTurns -= 1;
          if (actor.atkBuffTurns === 0) actor.atkBuffPercent = 0;
        }
        if (actor.spdBuffTurns > 0) {
          actor.spdBuffTurns -= 1;
          if (actor.spdBuffTurns === 0) actor.spdBuffPct = 0;
        }
        if (actor.critBuffTurns > 0) {
          actor.critBuffTurns -= 1;
          if (actor.critBuffTurns === 0) actor.critBuffPct = 0;
        }
        if (actor.invincibleTurns > 0) actor.invincibleTurns -= 1;
        if (actor.immunityTurns > 0) actor.immunityTurns -= 1;
        if (actor.defDebuffTurns > 0) {
          actor.defDebuffTurns -= 1;
          if (actor.defDebuffTurns === 0) actor.defDebuffPercent = 0;
        }
        currentUnits[actorIdx] = actor;
        unitsRef.current = currentUnits;
        setUnits([...currentUnits]);
        spawnPopup(actor.uid, 'PAUSED / FROZEN!', 'damage');
        pushLog(`❄ ${actor.name} ถูกหยุดเวลา / แช่แข็ง ข้ามเทิร์นนี้!`);
        timerRef.current = window.setTimeout(nextTurnCallback, Math.round(520 / speedRef.current));
        return;
      }

      // Start-of-turn Burn / Poison / Bleed DoT ticks on hero
      const dotParts: string[] = [];
      let dotTotal = 0;
      if (actor.burnTurns > 0) {
        const burnDmg = Math.max(15, Math.round(actor.maxHp * 0.05));
        dotTotal += burnDmg;
        dotParts.push(`BURN -${burnDmg}`);
      }
      if (actor.poisonTurns > 0) {
        const poisonDmg = Math.max(12, Math.round(actor.maxHp * 0.04));
        dotTotal += poisonDmg;
        dotParts.push(`POISON -${poisonDmg}`);
      }
      if (actor.bleedTurns > 0) {
        const bleedDmg = Math.max(12, Math.round(actor.maxHp * 0.035));
        dotTotal += bleedDmg;
        dotParts.push(`BLEED -${bleedDmg}`);
      }
      if (dotTotal > 0) {
        actor.hp = Math.max(0, actor.hp - dotTotal);
        spawnPopup(actor.uid, dotParts.join(' · '), 'damage');
        if (actor.hp <= 0) {
          currentUnits[actorIdx] = actor;
          unitsRef.current = currentUnits;
          setUnits([...currentUnits]);
          pushLog(`☠ ${actor.name} พ่ายแพ้จากสถานะผิดปกติ (${dotParts.join(', ')})!`);
          if (!currentUnits.some((u) => u.side === 'HERO' && u.hp > 0)) {
            window.setTimeout(() => finishBattle('DEFEAT'), 420);
          } else {
            timerRef.current = window.setTimeout(nextTurnCallback, Math.round(380 / speedRef.current));
          }
          return;
        }
      }

      const teamAuras = computeTeamAuraSummary(
        currentUnits.filter((u) => u.side === 'HERO' && u.hp > 0)
      );

      // Turn-start Relic 4-Pc effects (Hibiki 4-Pc + cooldown ticks)
      const turnRelicRes = applyTurnStartRelicEffects(currentUnits, actor.uid, relicTriggerRef.current);
      if (turnRelicRes.popups.length > 0 || turnRelicRes.logs.length > 0) {
        currentUnits.splice(0, currentUnits.length, ...turnRelicRes.units);
        actor = currentUnits[actorIdx];
        turnRelicRes.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
        turnRelicRes.logs.forEach((l) => pushLog(l));
      }

      // Start-of-turn Regen / HoT & Recovery Aura ticks (respects Deadman Corrupt Aura & HEAL_BLOCK)
      const totalRegenPct = (actor.regenTurns > 0 ? actor.regenPct : 0) + teamAuras.regenPct;
      const regenMult =
        (1 + (actor.relicBonuses?.regenEffPct || 0) / 100) *
        getHeroHealMultiplier(actor, currentUnits);
      if (totalRegenPct > 0 && actor.hp < actor.maxHp) {
        const regenHeal = Math.max(8, Math.round(((actor.maxHp * totalRegenPct) / 100) * regenMult));
        actor.hp = Math.min(actor.maxHp, actor.hp + regenHeal);
        heroHealRef.current[actor.uid] = (heroHealRef.current[actor.uid] || 0) + regenHeal;
        spawnPopup(actor.uid, `+${regenHeal} HoT`, 'heal');
      }
      if (actor.energyRegenTurns > 0) {
        const enRegenMult = 1 + (actor.relicBonuses?.energyRegenEffPct || 0) / 100;
        actor.energy = Math.min(100, actor.energy + Math.round(actor.energyRegenAmt * enRegenMult));
        actor.energyRegenTurns -= 1;
        if (actor.energyRegenTurns === 0) actor.energyRegenAmt = 0;
      }
      if (actor.regenTurns > 0) {
        actor.regenTurns -= 1;
        if (actor.regenTurns === 0) actor.regenPct = 0;
      }
      if (actionType === 'GUARD') {
        updateTeamAp(teamApRef.current + 1);
        setUnitAnim(actor.uid, 'SKILL', 560);
        if (!isBackgroundRef.current) soundFx.buff('sfx');
        const guardShield = Math.round(actor.maxHp * 0.14);
        actor.energy = Math.min(100, actor.energy + 20);
        actor.defBuffPercent = Math.max(actor.defBuffPercent, 25);
        actor.defBuffTurns = Math.max(actor.defBuffTurns, 2);
        actor.shieldHp = Math.max(actor.shieldHp, guardShield);
        actor.maxShieldHp = Math.max(actor.maxShieldHp, guardShield);
        if (actor.skillCooldown > 0) actor.skillCooldown -= 1;
        if (actor.invincibleTurns > 0) actor.invincibleTurns -= 1;
        if (actor.immunityTurns > 0) actor.immunityTurns -= 1;
        if (actor.defDebuffTurns > 0) {
          actor.defDebuffTurns -= 1;
          if (actor.defDebuffTurns === 0) actor.defDebuffPercent = 0;
        }
        actor = decayExtendedTrackers(actor);

        currentUnits[actorIdx] = actor;
        unitsRef.current = currentUnits;
        setUnits([...currentUnits]);
        spawnVfx(actor.uid, 'SHIELD');
        spawnPopup(actor.uid, `SHLD+${guardShield} · +1 AP`, 'buff');
        pushLog(`${actor.name} Guard (Shield +${guardShield}, DEF +25%, +1 AP)`);

        timerRef.current = window.setTimeout(() => {
          if (unitsRef.current.some((u) => u.side === 'ENEMY' && u.hp > 0)) {
            nextTurnCallback();
          }
        }, Math.round(760 / speedRef.current));
        return;
      }

      const skill =
        actionType === 'ULTIMATE'
          ? effSkills.ultimateSkill
          : actionType === 'ACTIVE'
            ? effSkills.activeSkill
            : effSkills.basicSkill;

      const formDef = actor.formMode === 'FINAL' ? getRiderFormDef(charDef.id) : null;
      const displaySkillName =
        formDef && actionType === 'ULTIMATE'
          ? formDef.enhancedUltimateName
          : formDef && actionType === 'ACTIVE'
            ? formDef.enhancedSkillName
            : skill.name;
      const formUltMult =
        formDef && actionType === 'ULTIMATE' ? 1 + formDef.enhancedUltimateMultBonus : 1;

      const atkDebuffPct = actor.atkDebuffTurns > 0 ? actor.atkDebuffPct : 0;
      const effectiveAtk = Math.round(
        actor.atk * Math.max(0.4, 1 + (actor.atkBuffPercent + teamAuras.atkPct - atkDebuffPct) / 100)
      );
      const skillScale = 1 + ((save.heroes[charDef.id]?.skillLevel || 1) - 1) * 0.05;
      const passiveCritBonus =
        (charDef.id === 'PR-L01' ? 0.1 : 0) +
        (charDef.id === 'PR-020M' ? 0.15 : 0) +
        (actor.critBuffTurns > 0 ? actor.critBuffPct / 100 : 0) +
        teamAuras.critPct / 100 +
        (skill.bonusCritRatePct ?? 0) / 100;

      const isOffensiveSkill = skill.target === 'ALL_ENEMIES' || skill.target === 'SINGLE_ENEMY';
      const spdScale = speedRef.current;
      const isCinematicUlt =
        actionType === 'ULTIMATE' && hasCinematicUltimate(charDef.id) && !isBackgroundRef.current;
      const allowUltAudio =
        actionType === 'ULTIMATE'
          ? !isBackgroundRef.current && soundFx.shouldPlayUltimateAudio(ultAudioUsedInStageRef.current)
          : !isBackgroundRef.current;
      if (actionType === 'ULTIMATE' && !isBackgroundRef.current) {
        ultAudioUsedInStageRef.current = true;
      }

      const oooHitIdx =
        charDef.id === 'PR-005'
          ? (oooHitCountRef.current[actor.uid] = (oooHitCountRef.current[actor.uid] || 0) + 1)
          : 0;

      const attackPalette = resolveRiderAttackPalette(charDef, actor.formMode || 'BASE');
      const attackVfxType = classifyAttackVfxType({
        actionType,
        skill,
        skillName: displaySkillName,
        charDef,
      });

      if (actionType === 'BASIC') {
        updateTeamAp(teamApRef.current + getBasicSkillApGain(skill));
        const basicPose =
          charDef.id === 'PR-005'
            ? resolveOooAttackAnim({ action: 'BASIC', hitCount: oooHitIdx, formMode: actor.formMode })
            : 'ATTACK';
        // Phase 1: Sprint/Dash approach -> Phase 2: Punch / Tora Claw / Medajalibur combo
        setUnitAnim(actor.uid, 'DASH', Math.round(320 / spdScale));
        if (isOffensiveSkill) {
          spawnAttackPhase(actor.uid, attackVfxType, attackPalette, 'START');
        }
        if (!isBackgroundRef.current) soundFx.attack();
        window.setTimeout(() => {
          if (battleStateRef.current !== 'FIGHTING') return;
          setUnitAnim(actor.uid, basicPose, Math.round(540 / spdScale));
          if (isOffensiveSkill) {
            spawnArenaAttack(attackVfxType, attackPalette, 'HERO_TO_ENEMY');
          }
        }, Math.round(130 / spdScale));
      } else if (actionType === 'ACTIVE') {
        updateTeamAp(teamApRef.current - activeApCost);
        if (isOffensiveSkill) {
          setUnitAnim(actor.uid, 'DASH', Math.round(320 / spdScale));
          spawnAttackPhase(actor.uid, attackVfxType, attackPalette, 'START');
          window.setTimeout(() => {
            if (battleStateRef.current !== 'FIGHTING') return;
            setUnitAnim(actor.uid, 'SLASH', Math.round(560 / spdScale));
            spawnArenaAttack(attackVfxType, attackPalette, 'HERO_TO_ENEMY');
          }, Math.round(140 / spdScale));
        } else {
          setUnitAnim(actor.uid, 'SKILL', Math.round(620 / spdScale));
        }
        if (!isBackgroundRef.current) soundFx.skill();
        triggerArenaImpact({
          shake: skill.target === 'ALL_ENEMIES' && skill.multiplier > 0,
        });
        const tag =
          skill.target === 'ALL_ENEMIES'
            ? `AOE · ${activeApCost} AP`
            : skill.target === 'SINGLE_ENEMY'
              ? `SINGLE · ${activeApCost} AP`
              : `SUPPORT · ${activeApCost} AP`;
        triggerCutIn(
          charDef,
          actor.customImageUrl,
          displaySkillName.toUpperCase(),
          `${actor.name} - ${tag}`,
          false,
          actor.formMode || 'BASE'
        );
      } else if (!isCinematicUlt) {
        // Ultimate: Phase 1 Rider Kick Prep crouch -> Phase 2 Airborne Flying Rider Kick Finisher!
        setUnitAnim(actor.uid, 'SKILL', Math.round(420 / spdScale));
        if (isOffensiveSkill) {
          spawnAttackPhase(actor.uid, attackVfxType, attackPalette, 'START');
        }
        if (allowUltAudio) {
          soundFx.ultimate();
        }
        if (isOffensiveSkill) {
          window.setTimeout(() => {
            if (battleStateRef.current !== 'FIGHTING') return;
            setUnitAnim(actor.uid, 'FINISHER', Math.round(700 / spdScale));
            spawnArenaAttack(attackVfxType, attackPalette, 'HERO_TO_ENEMY');
            triggerArenaImpact({
              shake: true,
              flash: 'amber',
            });
          }, Math.round(230 / spdScale));
        } else {
          triggerArenaImpact({ shake: true, flash: 'amber' });
        }
        triggerCutIn(
          charDef,
          actor.customImageUrl,
          displaySkillName.toUpperCase(),
          `${actor.name} (${charDef.id}) - ${formDef ? formDef.formName.toUpperCase() : 'RIDER FINISHER'}`,
          true,
          actor.formMode || 'BASE'
        );
      } else {
        setUnitAnim(actor.uid, 'SKILL', Math.round(600 / spdScale));
      }

      if (actionType === 'ULTIMATE') {
        actor.energy = 0;
        if ((skill.apDelta ?? 0) > 0) {
          updateTeamAp(teamApRef.current + skill.apDelta!);
          spawnPopup(actor.uid, `+${skill.apDelta} AP`, 'buff');
        }
      } else {
        const baseGain = skill.energyGain ?? (actionType === 'ACTIVE' ? 35 : 25);
        const basicBonus = actionType === 'BASIC' ? (actor.relicBonuses?.basicEnergyGainPct || 0) : 0;
        const regenBonus = actor.relicBonuses?.energyRegenEffPct || 0;
        const energyGain = Math.round(baseGain * (1 + (basicBonus + regenBonus) / 100));
        actor.energy = Math.min(100, actor.energy + energyGain);
      }
      if (actionType === 'ACTIVE') {
        actor.skillCooldown = 2;
      } else if (actor.skillCooldown > 0) {
        actor.skillCooldown -= 1;
      }

      if (actor.defBuffTurns > 0) {
        actor.defBuffTurns -= 1;
        if (actor.defBuffTurns === 0) actor.defBuffPercent = 0;
      }
      if (actor.atkBuffTurns > 0) {
        actor.atkBuffTurns -= 1;
        if (actor.atkBuffTurns === 0) actor.atkBuffPercent = 0;
      }
      if (actor.spdBuffTurns > 0) {
        actor.spdBuffTurns -= 1;
        if (actor.spdBuffTurns === 0) actor.spdBuffPct = 0;
      }
      if (actor.critBuffTurns > 0) {
        actor.critBuffTurns -= 1;
        if (actor.critBuffTurns === 0) actor.critBuffPct = 0;
      }
      if (actor.invincibleTurns > 0) actor.invincibleTurns -= 1;
      if (actor.immunityTurns > 0) actor.immunityTurns -= 1;
      if (actor.defDebuffTurns > 0) {
        actor.defDebuffTurns -= 1;
        if (actor.defDebuffTurns === 0) actor.defDebuffPercent = 0;
      }
      actor = decayExtendedTrackers(actor);
      currentUnits[actorIdx] = actor;

      const vfxKind = getElementVfxKind(charDef.element, false);
      const impactDelayMs = Math.round(
        (actionType === 'ULTIMATE' && isOffensiveSkill ? 400 : 250) / spdScale
      );

      const resolveImpactAndAdvance = (contactDelay: number, turnEndDelay: number) => {
        window.setTimeout(() => {
          if (battleStateRef.current !== 'FIGHTING') return;
          let latest = [...unitsRef.current];
          let actionTotalDmg = 0;
          let consumedStacks = 0;
          const isSupportTarget = !isOffensiveSkill;

          if (isSupportTarget && skill.explicitEffectsOnly) {
            if (!isBackgroundRef.current) soundFx.buff('sfx');
            spawnVfx(actor.uid, 'SHIELD');
            pushLog(`${actor.name} ใช้ ${displaySkillName}`);
          } else if (skill.target === 'TEAM_DEF_BUFF' || skill.target === 'SELF_SHIELD') {
            if (!isBackgroundRef.current) soundFx.buff('sfx');
            const pct = skill.buffPercent || 30;
            const turns = skill.buffTurns || 2;
            for (let i = 0; i < latest.length; i++) {
              if (latest[i].side === 'HERO' && latest[i].hp > 0) {
                if (skill.target === 'SELF_SHIELD' && latest[i].uid !== actor.uid) continue;
                const shieldAmt = Math.round(latest[i].maxHp * 0.24);
                latest[i] = {
                  ...latest[i],
                  defBuffPercent: Math.max(latest[i].defBuffPercent, pct),
                  defBuffTurns: Math.max(latest[i].defBuffTurns, turns),
                  shieldHp: Math.max(latest[i].shieldHp, shieldAmt),
                  maxShieldHp: Math.max(latest[i].maxShieldHp, shieldAmt),
                  immunityTurns: Math.max(latest[i].immunityTurns, skill.target === 'TEAM_DEF_BUFF' ? 2 : 1),
                };
                spawnVfx(latest[i].uid, 'SHIELD');
                spawnPopup(latest[i].uid, `SHLD +${shieldAmt} · IMMUN`, 'buff');
              }
            }
            pushLog(`${actor.name} ใช้ ${displaySkillName} (Shield +24% HP, DEF +${pct}%, กันสถานะ 2T)`);
          } else if (skill.target === 'TEAM_ATK_BUFF') {
            if (!isBackgroundRef.current) soundFx.buff('sfx');
            const pct = skill.buffPercent || 25;
            const turns = skill.buffTurns || 2;
            for (let i = 0; i < latest.length; i++) {
              if (latest[i].side === 'HERO' && latest[i].hp > 0) {
                latest[i] = {
                  ...latest[i],
                  atkBuffPercent: Math.max(latest[i].atkBuffPercent, pct),
                  atkBuffTurns: Math.max(latest[i].atkBuffTurns, turns),
                  spdBuffPct: Math.max(latest[i].spdBuffPct, 15),
                  spdBuffTurns: Math.max(latest[i].spdBuffTurns, turns),
                  critBuffPct: Math.max(latest[i].critBuffPct, 15),
                  critBuffTurns: Math.max(latest[i].critBuffTurns, turns),
                };
                spawnVfx(latest[i].uid, 'SHIELD');
                spawnPopup(latest[i].uid, `ATK+${pct}% · CRIT+15%`, 'buff');
              }
            }
            pushLog(`${actor.name} ใช้ ${displaySkillName} (ATK +${pct}%, SPD +15%, CRIT +15%)`);
          } else if (skill.target === 'TEAM_HEAL') {
            if (!isBackgroundRef.current) soundFx.buff('sfx');
            let totalHealed = 0;
            let sampleHeal = 0;
            for (let i = 0; i < latest.length; i++) {
              if (latest[i].side === 'HERO' && latest[i].hp > 0) {
                const healMult = getHeroHealMultiplier(latest[i], latest);
                const healAmt = Math.max(
                  10,
                  Math.round(
                    (effectiveAtk * 1.15 + latest[i].maxHp * 0.14) *
                      ((skill.healPercent || 25) / 25) *
                      healMult
                  )
                );
                sampleHeal = healAmt;
                const nextHp = Math.min(latest[i].maxHp, latest[i].hp + healAmt);
                totalHealed += Math.max(0, nextHp - latest[i].hp);
                latest[i] = {
                  ...latest[i],
                  hp: nextHp,
                  defDebuffPercent: 0,
                  defDebuffTurns: 0,
                  regenPct: Math.max(latest[i].regenPct, 8),
                  regenTurns: Math.max(latest[i].regenTurns, 2),
                  ...(skill.buffPercent
                    ? { defBuffPercent: skill.buffPercent, defBuffTurns: skill.buffTurns || 2 }
                    : {}),
                };
                spawnVfx(latest[i].uid, 'SHIELD');
                spawnPopup(latest[i].uid, `+${healAmt} · CLEANSE · HoT`, 'heal');
              }
            }
            heroHealRef.current[actor.uid] = (heroHealRef.current[actor.uid] || 0) + totalHealed;
            pushLog(`${actor.name} ใช้ ${displaySkillName} (+${sampleHeal} HP, Cleanse & Regen 2T)`);
          } else if (skill.target === 'ALL_ENEMIES') {
            const aliveHeroesNow = latest.filter((u) => u.side === 'HERO' && u.hp > 0);
            const aliveEnemiesNow = latest.filter((u) => u.side === 'ENEMY' && u.hp > 0);
            const enemyAuraTotals = getEnemyTeamAuraTotals(latest);
            const pickedEnemies = aliveEnemiesNow.slice(0, skill.maxTargets ?? aliveEnemiesNow.length);
            const totalMult = skill.multiplier * formUltMult;
            let anyCrit = false;
            const actorCritProb = Math.min(0.95, (actor.critRatePct ?? 15) / 100 + passiveCritBonus);
            const actorCritMult = ((actor.critDmgPct ?? 150) + teamAuras.critDmgPct) / 100;

            pickedEnemies.forEach((picked, enemyHitOrder) => {
              const i = latest.findIndex((u) => u.uid === picked.uid);
              if (i === -1 || latest[i].hp <= 0) return;
              const target = latest[i];
              const enemyKit = resolveEnemyKit(target.enemyDef);
              const wantsDebuff = skillHasAnyDebuffOrDispel(skill);
              if (totalMult <= 0) {
                if (wantsDebuff && enemyKit.passive.antiHackOnce && !target.antiHackBlockUsed) {
                  latest[i] = { ...target, antiHackBlockUsed: true };
                  spawnPopup(target.uid, 'ANTI-HACK!', 'buff');
                  pushLog(`🛡 ${target.name} ใช้ Anti-Hack กันดีบัฟครั้งแรก!`);
                  return;
                }
                const deb = applyHitDebuffsToTarget(target, skill, BATTLE_UNIT_ADAPTER);
                latest[i] = deb.next;
                spawnAttackPhase(target.uid, 'DEBUFF_SUPPORT_ATTACK', attackPalette, 'IMPACT_END');
                if (deb.tags.length > 0) spawnPopup(target.uid, deb.tags.join(' '), 'damage');
                return;
              }
              if ((enemyKit.passive.dodgePct || 0) > 0 && Math.random() * 100 < enemyKit.passive.dodgePct!) {
                spawnPopup(target.uid, 'DODGE!', 'buff');
                pushLog(`💨 ${target.name} หลบการโจมตีของ ${actor.name} ได้!`);
                return;
              }
              const isGlance = actor.accDebuffTurns > 0 && Math.random() * 100 < actor.accDebuffPct;
              const isCrit = !isGlance && Math.random() < actorCritProb;
              if (isCrit) anyCrit = true;
              const cond = computeConditionalDamageMult({
                actor,
                target,
                allies: aliveHeroesNow,
                enemies: aliveEnemiesNow,
                skill,
                isUltimate: actionType === 'ULTIMATE',
              });
              consumedStacks = Math.max(consumedStacks, cond.consumedStacks);
              const targetIsDebuffed = countUnitDebuffs(target) > 0;
              const targetHadBuff = target.atkBuffTurns > 0 || target.defBuffTurns > 0 || target.spdBuffTurns > 0 || target.critBuffTurns > 0 || target.shieldHp > 0 || target.invincibleTurns > 0;
              const relic2PcDmgMult =
                1 +
                (targetIsDebuffed ? (actor.relicBonuses?.debuffedDmgPct || 0) / 100 : 0) +
                (target.burnTurns > 0 ? (actor.relicBonuses?.burnDmgPct || 0) / 100 : 0) +
                ((skill.hits || 1) > 1 ? (actor.relicBonuses?.multiHitDmgPct || 0) / 100 : 0) +
                (actor.spd > target.spd ? (actor.relicBonuses?.spdDiffDmgPct || 0) / 100 : 0);
              const enemyMitCut = Math.min(
                0.45,
                ((enemyKit.passive.dmgCutPct || 0) + enemyAuraTotals.defensiveWardPct) / 100
              );
              const effTargetDef = Math.round(
                target.def * (1 + (target.defBuffTurns > 0 ? target.defBuffPercent : 0) / 100)
              );
              const dmgRes = computeFinalElementalDamage({
                atk: effectiveAtk,
                skillMult: totalMult,
                defenderDef: effTargetDef,
                defDebuffPct: target.defDebuffPercent || 0,
                ignoreDefPct: (skill.ignoreDefPct || 0) + (actor.relicBonuses?.defPenPct || 0),
                attackerElement: charDef.element,
                defenderElement: target.enemyDef?.element,
                critMult: isCrit ? actorCritMult : 1,
                extraMult: skillScale * cond.mult * relic2PcDmgMult * Math.max(0.55, 1 - enemyMitCut) * (isGlance ? 0.7 : 1),
                minDamageFloor: 25,
              });
              const elMult = dmgRes.matchup.multiplier;
              const elTag = isGlance ? 'GLANCE ' : dmgRes.matchup.relation === 'OPPOSITE' ? 'COUNTER! ' : elMult >= 1.5 ? 'WEAK! ' : elMult < 1 ? 'RESIST ' : '';
              let mitigated = dmgRes.damage;
              const shieldRes = applyShieldDamageAbsorption(target.shieldHp, mitigated);
              const enemyEnGain = shieldRes.absorbed > 0 && target.gaugeGuard ? 20 : 10;
              let nextEnemy: BattleUnit = {
                ...target,
                hp: Math.max(0, target.hp - shieldRes.remainingDmg),
                shieldHp: shieldRes.nextShieldHp,
                gaugeGuard: shieldRes.nextShieldHp > 0 ? target.gaugeGuard : false,
                energy: Math.min(100, target.energy + enemyEnGain),
                anim: 'DAMAGE',
              };
              let debTags: string[] = [];
              let debDispelled = 0;
              if (wantsDebuff && enemyKit.passive.antiHackOnce && !nextEnemy.antiHackBlockUsed) {
                nextEnemy.antiHackBlockUsed = true;
                debTags = ['ANTI-HACK!'];
              } else {
                const deb = applyHitDebuffsToTarget(nextEnemy, skill, BATTLE_UNIT_ADAPTER);
                nextEnemy = deb.next;
                debTags = deb.tags;
                debDispelled = deb.dispelled;
              }
              latest[i] = nextEnemy;
              const postHit = applyPostHitRelicEffects({
                units: latest,
                actorUid: actor.uid,
                targetUid: target.uid,
                actionType,
                isCrit,
                wasDebuffedBefore: targetIsDebuffed,
                wasBurningBefore: target.burnTurns > 0,
                wasDefDownBefore: target.defDebuffTurns > 0,
                wasMarkedBefore: target.vulnTurns > 0,
                hadBuffBefore: targetHadBuff,
                dispelledCount: debDispelled,
                appliedDefDown: Boolean(skill.enemyDefDownPct && skill.enemyDefDownPct > 0),
                targetCount: pickedEnemies.length,
                adapter: BATTLE_UNIT_ADAPTER,
                state: relicTriggerRef.current,
                lifestealPct: actor.relicBonuses?.lifestealPct || 0,
                damageDealt: mitigated,
              });
              latest = postHit.units;
              if (postHit.bonusDamage > 0) {
                mitigated += postHit.bonusDamage;
                const bonusShd = applyShieldDamageAbsorption(latest[i].shieldHp, postHit.bonusDamage);
                latest[i] = {
                  ...latest[i],
                  hp: Math.max(0, latest[i].hp - bonusShd.remainingDmg),
                  shieldHp: bonusShd.nextShieldHp,
                };
              }
              postHit.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
              postHit.logs.forEach((l) => pushLog(l));

              // Enemy reactive passives: lowHpTrigger (Shadow Moon), clockReset (Cronus), revive (Orphnoch/Genm/Ohma), deathAtkUpAllies (Jyamato)
              let curE = latest[i];
              const hpPctNow = (curE.hp / Math.max(1, curE.maxHp)) * 100;
              if (curE.hp > 0 && !curE.lowHpTriggered && enemyKit.passive.lowHpTrigger && hpPctNow < enemyKit.passive.lowHpTrigger.thresholdPct) {
                const lt = enemyKit.passive.lowHpTrigger;
                const shd = Math.round(curE.maxHp * (lt.shieldPct / 100));
                curE = {
                  ...curE,
                  lowHpTriggered: true,
                  atkBuffPercent: Math.max(curE.atkBuffPercent, lt.atkPct),
                  atkBuffTurns: Math.max(curE.atkBuffTurns, lt.atkTurns),
                  shieldHp: Math.max(curE.shieldHp, shd),
                  maxShieldHp: Math.max(curE.maxShieldHp, shd),
                };
                spawnPopup(curE.uid, `ECLIPSE! +SHD · ATK+${lt.atkPct}%`, 'buff');
                pushLog(`⚡ ${curE.name} เปิดใช้งาน ${enemyKit.passive.name}!`);
              }
              if (curE.hp > 0 && !curE.clockResetTriggered && enemyKit.passive.clockReset && hpPctNow < enemyKit.passive.clockReset.thresholdPct) {
                const cr = enemyKit.passive.clockReset;
                const cl = cleanseTrackers(curE, 'ALL', (u) => ({ ...u, defDebuffPercent: 0, defDebuffTurns: 0 }));
                const rHeal = Math.round(curE.maxHp * (cr.healPct / 100));
                curE = { ...cl.next, clockResetTriggered: true, hp: Math.min(curE.maxHp, curE.hp + rHeal) };
                spawnPopup(curE.uid, `CLOCK RESET +${rHeal}!`, 'heal');
                pushLog(`⏱ ${curE.name} ใช้ Clock Reset ล้างดีบัฟและฟื้นฟู +${rHeal} HP!`);
              }
              if (curE.hp <= 0 && !curE.reviveUsed && (curE.revivePctOverride ?? 0) > 0) {
                const revHp = Math.max(60, Math.round(curE.maxHp * ((curE.revivePctOverride || 15) / 100)));
                curE = { ...curE, hp: revHp, reviveUsed: true };
                spawnPopup(curE.uid, `REVIVE +${revHp}!`, 'heal');
                pushLog(`✦ ${curE.name} คืนชีพจาก ${enemyKit.passive.name} (+${revHp} HP)!`);
              } else if (curE.hp <= 0 && enemyKit.passive.deathAtkUpAllies) {
                const da = enemyKit.passive.deathAtkUpAllies;
                latest = latest.map((u) => {
                  if (u.side === 'ENEMY' && u.uid !== curE.uid && u.hp > 0) {
                    spawnPopup(u.uid, `ATK+${da.pct}%!`, 'buff');
                    return {
                      ...u,
                      atkBuffPercent: Math.max(u.atkBuffPercent, da.pct),
                      atkBuffTurns: Math.max(u.atkBuffTurns, da.turns),
                    };
                  }
                  return u;
                });
                pushLog(`🌿 ${curE.name} มอบ ATK+${da.pct}% ให้พวกพ้องก่อนพ่ายแพ้!`);
              }
              latest[i] = curE;

              // Enemy Reflect / Counter (e.g. Kamen Rider Jyao)
              const aIdxNow = latest.findIndex((u) => u.uid === actor.uid);
              if (aIdxNow !== -1 && latest[aIdxNow].hp > 0 && latest[aIdxNow].invincibleTurns <= 0) {
                if (target.reflectTurns > 0 && target.reflectPct > 0 && mitigated > 0) {
                  const refDmg = Math.max(12, Math.round((mitigated * target.reflectPct) / 100));
                  const rShd = applyShieldDamageAbsorption(latest[aIdxNow].shieldHp, refDmg);
                  latest[aIdxNow] = {
                    ...latest[aIdxNow],
                    hp: Math.max(0, latest[aIdxNow].hp - rShd.remainingDmg),
                    shieldHp: rShd.nextShieldHp,
                  };
                  spawnPopup(actor.uid, `REFLECT -${refDmg}`, 'damage');
                }
                if (
                  curE.hp > 0 &&
                  (enemyKit.passive.counterChancePct || 0) > 0 &&
                  latest[aIdxNow].hp > 0 &&
                  Math.random() * 100 < enemyKit.passive.counterChancePct!
                ) {
                  const cMult = enemyKit.passive.counterMult ?? 0.7;
                  const cDmg = Math.max(18, Math.round(curE.atk * cMult));
                  const cShd = applyShieldDamageAbsorption(latest[aIdxNow].shieldHp, cDmg);
                  latest[aIdxNow] = {
                    ...latest[aIdxNow],
                    hp: Math.max(0, latest[aIdxNow].hp - cShd.remainingDmg),
                    shieldHp: cShd.nextShieldHp,
                  };
                  spawnPopup(actor.uid, `COUNTER -${cDmg}`, 'crit');
                  pushLog(`⚡ ${curE.name} สวนกลับ ${actor.name} (-${cDmg})!`);
                }
              }

              actionTotalDmg += mitigated;
              const isKill = latest[i].hp <= 0;
              const isOverkill = isKill && (mitigated - target.hp) / Math.max(1, target.maxHp) >= 0.25;
              const isLastEnemy = isKill && latest.filter((u) => u.side === 'ENEMY' && u.hp > 0).length === 0;
              const impactType = resolveImpactAttackVfxType(attackVfxType, {
                isCrit,
                isKill,
                isOverkill,
                isLastEnemy,
              });
              spawnAttackPhase(target.uid, impactType, attackPalette, 'IMPACT_END');
              if (charDef.id === 'PR-005') {
                spawnVfx(
                  target.uid,
                  resolveOooOnHitVfxKind({
                    action: actionType === 'ULTIMATE' ? 'ULTIMATE' : 'ACTIVE',
                    formMode: actor.formMode,
                    isCrit,
                    isWeak: elMult > 1,
                    hitIndex: oooHitIdx,
                    targetIndex: enemyHitOrder,
                  })
                );
              }
              const shdTag = shieldRes.absorbed > 0 ? ` (SHLD-${shieldRes.absorbed})` : '';
              const suffix = debTags.length > 0 ? ` ${debTags[0]}` : '';
              spawnPopup(
                target.uid,
                `${isCrit ? 'CRIT! ' : elTag}-${mitigated}${shdTag}${suffix}`,
                isCrit ? 'crit' : 'damage'
              );
            });
            if (totalMult <= 0) {
              if (!isBackgroundRef.current) soundFx.buff('sfx');
              pushLog(`${actor.name} ใช้ ${displaySkillName} ใส่ศัตรูทุกตัว`);
            } else {
              if (anyCrit || actionType === 'ULTIMATE') {
                triggerArenaImpact({ shake: true, flash: actionType === 'ULTIMATE' ? 'amber' : undefined });
              }
              heroDamageRef.current[actor.uid] = (heroDamageRef.current[actor.uid] || 0) + actionTotalDmg;
              if (!isBackgroundRef.current) soundFx.hit();
              pushLog(`${actor.name} ใช้ ${displaySkillName} (${actionTotalDmg.toLocaleString()} AOE DMG)`);
            }
          } else {
            const aliveHeroesNow = latest.filter((u) => u.side === 'HERO' && u.hp > 0);
            const aliveEnemiesNow = latest.filter((u) => u.side === 'ENEMY' && u.hp > 0);
            const enemyAuraTotals = getEnemyTeamAuraTotals(latest);
            const target = [...aliveEnemiesNow].sort((a, b) => a.hp - b.hp)[0];
            if (target) {
              const tIdx = latest.findIndex((u) => u.uid === target.uid);
              const curTarget = latest[tIdx];
              const enemyKit = resolveEnemyKit(curTarget.enemyDef);
              const wantsDebuff = skillHasAnyDebuffOrDispel(skill);
              const totalMult = skill.multiplier * formUltMult;
              if (totalMult <= 0) {
                if (wantsDebuff && enemyKit.passive.antiHackOnce && !curTarget.antiHackBlockUsed) {
                  latest[tIdx] = { ...curTarget, antiHackBlockUsed: true };
                  spawnPopup(target.uid, 'ANTI-HACK!', 'buff');
                  pushLog(`🛡 ${target.name} ใช้ Anti-Hack กันดีบัฟครั้งแรก!`);
                } else {
                  const deb = applyHitDebuffsToTarget(curTarget, skill, BATTLE_UNIT_ADAPTER);
                  latest[tIdx] = deb.next;
                  if (!isBackgroundRef.current) soundFx.buff('sfx');
                  spawnAttackPhase(target.uid, 'DEBUFF_SUPPORT_ATTACK', attackPalette, 'IMPACT_END');
                  if (deb.tags.length > 0) spawnPopup(target.uid, deb.tags.join(' '), 'damage');
                  pushLog(`${actor.name} ใช้ ${displaySkillName} ใส่ ${target.name}${deb.tags.length > 0 ? ` (${deb.tags.join(', ')})` : ''}`);
                }
              } else if ((enemyKit.passive.dodgePct || 0) > 0 && Math.random() * 100 < enemyKit.passive.dodgePct!) {
                spawnPopup(target.uid, 'DODGE!', 'buff');
                pushLog(`💨 ${target.name} หลบการโจมตีของ ${actor.name} ได้!`);
              } else {
                const isGlance = actor.accDebuffTurns > 0 && Math.random() * 100 < actor.accDebuffPct;
                const actorCritProb = Math.min(0.95, (actor.critRatePct ?? 15) / 100 + passiveCritBonus);
                const actorCritMult = ((actor.critDmgPct ?? 150) + teamAuras.critDmgPct) / 100;
                const isCrit = !isGlance && Math.random() < actorCritProb;
                const cond = computeConditionalDamageMult({
                  actor,
                  target: curTarget,
                  allies: aliveHeroesNow,
                  enemies: aliveEnemiesNow,
                  skill,
                  isUltimate: actionType === 'ULTIMATE',
                });
                consumedStacks = cond.consumedStacks;
                const targetIsDebuffed = countUnitDebuffs(curTarget) > 0;
                const targetHadBuff = curTarget.atkBuffTurns > 0 || curTarget.defBuffTurns > 0 || curTarget.spdBuffTurns > 0 || curTarget.critBuffTurns > 0 || curTarget.shieldHp > 0 || curTarget.invincibleTurns > 0;
                const relic2PcDmgMult =
                  1 +
                  (targetIsDebuffed ? (actor.relicBonuses?.debuffedDmgPct || 0) / 100 : 0) +
                  (curTarget.burnTurns > 0 ? (actor.relicBonuses?.burnDmgPct || 0) / 100 : 0) +
                  ((skill.hits || 1) > 1 ? (actor.relicBonuses?.multiHitDmgPct || 0) / 100 : 0) +
                  (actor.spd > curTarget.spd ? (actor.relicBonuses?.spdDiffDmgPct || 0) / 100 : 0);
                const enemyMitCut = Math.min(
                  0.45,
                  ((enemyKit.passive.dmgCutPct || 0) + enemyAuraTotals.defensiveWardPct) / 100
                );
                const effTargetDef = Math.round(
                  curTarget.def * (1 + (curTarget.defBuffTurns > 0 ? curTarget.defBuffPercent : 0) / 100)
                );
                const dmgRes = computeFinalElementalDamage({
                  atk: effectiveAtk,
                  skillMult: totalMult,
                  defenderDef: effTargetDef,
                  defDebuffPct: curTarget.defDebuffPercent || 0,
                  ignoreDefPct: (skill.ignoreDefPct || 0) + (actor.relicBonuses?.defPenPct || 0),
                  attackerElement: charDef.element,
                  defenderElement: curTarget.enemyDef?.element,
                  critMult: isCrit ? actorCritMult : 1,
                  extraMult: skillScale * cond.mult * relic2PcDmgMult * Math.max(0.55, 1 - enemyMitCut) * (isGlance ? 0.7 : 1),
                  minDamageFloor: 25,
                });
                const elMult = dmgRes.matchup.multiplier;
                const elTag = isGlance ? 'GLANCE ' : dmgRes.matchup.relation === 'OPPOSITE' ? 'COUNTER! ' : elMult >= 1.5 ? 'WEAK! ' : elMult < 1 ? 'RESIST ' : '';
                const mitigated = dmgRes.damage;
                let followUpDmg = 0;
                if (skill.followUpMult && skill.followUpMult > 0) {
                  const fuMult = 1 + (actor.relicBonuses?.followUpDmgPct || 0) / 100;
                  followUpDmg = computeFinalElementalDamage({
                    atk: effectiveAtk,
                    skillMult: skill.followUpMult,
                    defenderDef: effTargetDef,
                    defDebuffPct: curTarget.defDebuffPercent || 0,
                    ignoreDefPct: (skill.ignoreDefPct || 0) + (actor.relicBonuses?.defPenPct || 0),
                    attackerElement: charDef.element,
                    defenderElement: curTarget.enemyDef?.element,
                    extraMult: fuMult * skillScale * Math.max(0.55, 1 - enemyMitCut),
                    minDamageFloor: 15,
                  }).damage;
                }
                let combined = mitigated + followUpDmg;
                const shieldRes = applyShieldDamageAbsorption(curTarget.shieldHp, combined);
                const enemyEnGain = shieldRes.absorbed > 0 && curTarget.gaugeGuard ? 20 : 10;
                let nextEnemy: BattleUnit = {
                  ...curTarget,
                  hp: Math.max(0, curTarget.hp - shieldRes.remainingDmg),
                  shieldHp: shieldRes.nextShieldHp,
                  gaugeGuard: shieldRes.nextShieldHp > 0 ? curTarget.gaugeGuard : false,
                  energy: Math.min(100, curTarget.energy + enemyEnGain),
                  anim: 'DAMAGE',
                };
                let debTags: string[] = [];
                let debDispelled = 0;
                if (wantsDebuff && enemyKit.passive.antiHackOnce && !nextEnemy.antiHackBlockUsed) {
                  nextEnemy.antiHackBlockUsed = true;
                  debTags = ['ANTI-HACK!'];
                } else {
                  const deb = applyHitDebuffsToTarget(nextEnemy, skill, BATTLE_UNIT_ADAPTER);
                  nextEnemy = deb.next;
                  debTags = deb.tags;
                  debDispelled = deb.dispelled;
                }
                latest[tIdx] = nextEnemy;
                const postHit = applyPostHitRelicEffects({
                  units: latest,
                  actorUid: actor.uid,
                  targetUid: curTarget.uid,
                  actionType,
                  isCrit,
                  wasDebuffedBefore: targetIsDebuffed,
                  wasBurningBefore: curTarget.burnTurns > 0,
                  wasDefDownBefore: curTarget.defDebuffTurns > 0,
                  wasMarkedBefore: curTarget.vulnTurns > 0,
                  hadBuffBefore: targetHadBuff,
                  dispelledCount: debDispelled,
                  appliedDefDown: Boolean(skill.enemyDefDownPct && skill.enemyDefDownPct > 0),
                  targetCount: 1,
                  adapter: BATTLE_UNIT_ADAPTER,
                  state: relicTriggerRef.current,
                  lifestealPct: actor.relicBonuses?.lifestealPct || 0,
                  damageDealt: combined,
                });
                latest = postHit.units;
                if (postHit.bonusDamage > 0) {
                  combined += postHit.bonusDamage;
                  const bShd = applyShieldDamageAbsorption(latest[tIdx].shieldHp, postHit.bonusDamage);
                  latest[tIdx] = {
                    ...latest[tIdx],
                    hp: Math.max(0, latest[tIdx].hp - bShd.remainingDmg),
                    shieldHp: bShd.nextShieldHp,
                  };
                }
                postHit.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
                postHit.logs.forEach((l) => pushLog(l));

                // Reactive enemy passives (lowHpTrigger, clockReset, revive, deathAtkUpAllies)
                let curE = latest[tIdx];
                const hpPctNow = (curE.hp / Math.max(1, curE.maxHp)) * 100;
                if (curE.hp > 0 && !curE.lowHpTriggered && enemyKit.passive.lowHpTrigger && hpPctNow < enemyKit.passive.lowHpTrigger.thresholdPct) {
                  const lt = enemyKit.passive.lowHpTrigger;
                  const shd = Math.round(curE.maxHp * (lt.shieldPct / 100));
                  curE = {
                    ...curE,
                    lowHpTriggered: true,
                    atkBuffPercent: Math.max(curE.atkBuffPercent, lt.atkPct),
                    atkBuffTurns: Math.max(curE.atkBuffTurns, lt.atkTurns),
                    shieldHp: Math.max(curE.shieldHp, shd),
                    maxShieldHp: Math.max(curE.maxShieldHp, shd),
                  };
                  spawnPopup(curE.uid, `ECLIPSE! +SHD · ATK+${lt.atkPct}%`, 'buff');
                  pushLog(`⚡ ${curE.name} เปิดใช้งาน ${enemyKit.passive.name}!`);
                }
                if (curE.hp > 0 && !curE.clockResetTriggered && enemyKit.passive.clockReset && hpPctNow < enemyKit.passive.clockReset.thresholdPct) {
                  const cr = enemyKit.passive.clockReset;
                  const cl = cleanseTrackers(curE, 'ALL', (u) => ({ ...u, defDebuffPercent: 0, defDebuffTurns: 0 }));
                  const rHeal = Math.round(curE.maxHp * (cr.healPct / 100));
                  curE = { ...cl.next, clockResetTriggered: true, hp: Math.min(curE.maxHp, curE.hp + rHeal) };
                  spawnPopup(curE.uid, `CLOCK RESET +${rHeal}!`, 'heal');
                  pushLog(`⏱ ${curE.name} ใช้ Clock Reset ล้างดีบัฟและฟื้นฟู +${rHeal} HP!`);
                }
                if (curE.hp <= 0 && !curE.reviveUsed && (curE.revivePctOverride ?? 0) > 0) {
                  const revHp = Math.max(60, Math.round(curE.maxHp * ((curE.revivePctOverride || 15) / 100)));
                  curE = { ...curE, hp: revHp, reviveUsed: true };
                  spawnPopup(curE.uid, `REVIVE +${revHp}!`, 'heal');
                  pushLog(`✦ ${curE.name} คืนชีพจาก ${enemyKit.passive.name} (+${revHp} HP)!`);
                } else if (curE.hp <= 0 && enemyKit.passive.deathAtkUpAllies) {
                  const da = enemyKit.passive.deathAtkUpAllies;
                  latest = latest.map((u) => {
                    if (u.side === 'ENEMY' && u.uid !== curE.uid && u.hp > 0) {
                      spawnPopup(u.uid, `ATK+${da.pct}%!`, 'buff');
                      return {
                        ...u,
                        atkBuffPercent: Math.max(u.atkBuffPercent, da.pct),
                        atkBuffTurns: Math.max(u.atkBuffTurns, da.turns),
                      };
                    }
                    return u;
                  });
                  pushLog(`🌿 ${curE.name} มอบ ATK+${da.pct}% ให้พวกพ้องก่อนพ่ายแพ้!`);
                }
                latest[tIdx] = curE;

                // Enemy Reflect / Counter (e.g. Kamen Rider Jyao)
                const aIdxNow = latest.findIndex((u) => u.uid === actor.uid);
                if (aIdxNow !== -1 && latest[aIdxNow].hp > 0 && latest[aIdxNow].invincibleTurns <= 0) {
                  if (curTarget.reflectTurns > 0 && curTarget.reflectPct > 0 && combined > 0) {
                    const refDmg = Math.max(12, Math.round((combined * curTarget.reflectPct) / 100));
                    const rShd = applyShieldDamageAbsorption(latest[aIdxNow].shieldHp, refDmg);
                    latest[aIdxNow] = {
                      ...latest[aIdxNow],
                      hp: Math.max(0, latest[aIdxNow].hp - rShd.remainingDmg),
                      shieldHp: rShd.nextShieldHp,
                    };
                    spawnPopup(actor.uid, `REFLECT -${refDmg}`, 'damage');
                  }
                  if (
                    curE.hp > 0 &&
                    (enemyKit.passive.counterChancePct || 0) > 0 &&
                    latest[aIdxNow].hp > 0 &&
                    Math.random() * 100 < enemyKit.passive.counterChancePct!
                  ) {
                    const cMult = enemyKit.passive.counterMult ?? 0.7;
                    const cDmg = Math.max(18, Math.round(curE.atk * cMult));
                    const cShd = applyShieldDamageAbsorption(latest[aIdxNow].shieldHp, cDmg);
                    latest[aIdxNow] = {
                      ...latest[aIdxNow],
                      hp: Math.max(0, latest[aIdxNow].hp - cShd.remainingDmg),
                      shieldHp: cShd.nextShieldHp,
                    };
                    spawnPopup(actor.uid, `COUNTER -${cDmg}`, 'crit');
                    pushLog(`⚡ ${curE.name} สวนกลับ ${actor.name} (-${cDmg})!`);
                  }
                }

                actionTotalDmg = combined;
                heroDamageRef.current[actor.uid] = (heroDamageRef.current[actor.uid] || 0) + combined;
                if (isCrit || actionType === 'ULTIMATE') {
                  triggerArenaImpact({ shake: true, flash: actionType === 'ULTIMATE' ? 'amber' : undefined });
                }
                if (!isBackgroundRef.current) soundFx.hit();
                const isKill = latest[tIdx].hp <= 0;
                const isOverkill = isKill && (combined - curTarget.hp) / Math.max(1, curTarget.maxHp) >= 0.25;
                const isLastEnemy = isKill && latest.filter((u) => u.side === 'ENEMY' && u.hp > 0).length === 0;
                const impactType = resolveImpactAttackVfxType(attackVfxType, {
                  isCrit,
                  isKill,
                  isOverkill,
                  isLastEnemy,
                });
                spawnAttackPhase(target.uid, impactType, attackPalette, 'IMPACT_END');
                if (charDef.id === 'PR-005') {
                  spawnVfx(
                    target.uid,
                    resolveOooOnHitVfxKind({
                      action: actionType === 'ULTIMATE' ? 'ULTIMATE' : actionType === 'ACTIVE' ? 'ACTIVE' : 'BASIC',
                      formMode: actor.formMode,
                      isCrit,
                      isWeak: elMult > 1,
                      hitIndex: oooHitIdx,
                      targetIndex: 0,
                    })
                  );
                }
                const hitsTag = skill.hits && skill.hits > 1 ? ` x${skill.hits}` : '';
                const shdTag = shieldRes.absorbed > 0 ? ` (SHLD-${shieldRes.absorbed})` : '';
                const debTag = debTags.length > 0 ? ` ${debTags[0]}` : '';
                spawnPopup(
                  target.uid,
                  `${isCrit ? 'CRIT! ' : elTag}-${mitigated}${hitsTag}${shdTag}${debTag}`,
                  isCrit ? 'crit' : 'damage'
                );
                if (followUpDmg > 0) {
                  window.setTimeout(() => spawnPopup(target.uid, `VICE -${followUpDmg}`, 'damage'), 140);
                }
                pushLog(
                  `${actor.name} ใช้ ${displaySkillName} ใส่ ${target.name} (-${combined.toLocaleString()}${
                    elMult > 1 ? ` · ${dmgRes.matchup.labelTh}` : elMult < 1 ? ` · ${dmgRes.matchup.labelTh}` : ''
                  }${debTags.length > 0 ? `, ${debTags.join(', ')}` : ''})`
                );
              }
            }
          }

          if (skill.grantsSelfInvincibleTurns && skill.grantsSelfInvincibleTurns > 0) {
            const aIdx = latest.findIndex((u) => u.uid === actor.uid);
            if (aIdx !== -1 && latest[aIdx].hp > 0) {
              const aegisShield = Math.round(latest[aIdx].maxHp * 0.35);
              latest[aIdx] = {
                ...latest[aIdx],
                invincibleTurns: Math.max(latest[aIdx].invincibleTurns, skill.grantsSelfInvincibleTurns),
                immunityTurns: Math.max(latest[aIdx].immunityTurns, 2),
                shieldHp: Math.max(latest[aIdx].shieldHp, aegisShield),
                maxShieldHp: Math.max(latest[aIdx].maxShieldHp, aegisShield),
                energyRegenAmt: Math.max(latest[aIdx].energyRegenAmt, 15),
                energyRegenTurns: Math.max(latest[aIdx].energyRegenTurns, 2),
              };
              spawnVfx(actor.uid, 'SHIELD');
              spawnPopup(actor.uid, 'AEGIS · INVINCIBLE!', 'buff');
              pushLog(`★ ${actor.name} เข้าสู่สถานะอมตะ MUTEKI + Aegis Shield (${skill.grantsSelfInvincibleTurns} เทิร์น)!`);
            }
          }

          // Shared 31-Rider compendium utility effects
          const heroHpBefore = new Map(latest.filter((u) => u.side === 'HERO').map((u) => [u.uid, u.hp]));
          const util = applySkillUtilityEffects({
            units: latest,
            actorUid: actor.uid,
            skill,
            adapter: BATTLE_UNIT_ADAPTER,
            totalDamageDealt: actionTotalDmg,
            isSupportAction: isSupportTarget,
            consumedStacks,
            isUltimate: actionType === 'ULTIMATE',
          });
          latest = util.units;
          // Enforce Deadman Corrupt Aura & HEAL_BLOCK on utility heals
          let utilHealed = 0;
          latest = latest.map((u) => {
            if (u.side !== 'HERO') return u;
            const before = heroHpBefore.get(u.uid) ?? u.hp;
            const rawDelta = Math.max(0, u.hp - before);
            if (rawDelta <= 0) return u;
            const hMult = getHeroHealMultiplier(u, latest);
            const adjDelta = hMult < 1 ? Math.max(1, Math.round(rawDelta * hMult)) : rawDelta;
            utilHealed += adjDelta;
            return adjDelta === rawDelta ? u : { ...u, hp: Math.min(u.maxHp, before + adjDelta) };
          });
          if (utilHealed > 0) {
            heroHealRef.current[actor.uid] = (heroHealRef.current[actor.uid] || 0) + utilHealed;
          }
          util.popups.forEach((p) => spawnPopup(p.uid, p.text, popupKindToTone(p.kind)));
          util.logs.forEach((l) => pushLog(l));
          if (util.bonusApDelta !== 0) {
            updateTeamAp(teamApRef.current + util.bonusApDelta);
          }
          if (util.extraTurnUid) {
            pendingBonusTurnUidRef.current = util.extraTurnUid;
          }
          if (util.advanceTeamPct > 0) {
            const reordered = reorderUidOrderAdvanceTeam(
              turnOrderRef.current,
              turnCursorRef.current.idx,
              latest,
              'HERO'
            );
            turnOrderRef.current = reordered;
            setTurnOrder(reordered);
          }
          if (util.triggeredDropBoost) {
            dropBoostActiveRef.current = true;
          }

          // Post-action 4-Pc Relic Set triggers (Muteki, OOO, Den-O, Zi-O, Zero-One, Kabuto, Faiz, Agito, My-th, Ex-Aid, Gotchard, Wizard, Decade, Fourze, Gavv, Gaim, Build)
          const postActionRelic = applyPostActionRelicEffects({
            units: latest,
            actorUid: actor.uid,
            actionType,
            didHealAlly: utilHealed > 0 || skill.target === 'TEAM_HEAL',
            didCleanseTeam: Boolean(skill.cleanseTeamDebuffs) || skill.target === 'TEAM_HEAL',
            didCleanseAlly: Boolean(skill.cleanseLowestAlly),
            didGrantShield: Boolean(skill.teamShieldPct || skill.selfShieldPct) || skill.target === 'TEAM_DEF_BUFF' || skill.target === 'SELF_SHIELD',
            didGrantAtkOrDefBuff: Boolean(skill.teamAtkBuffPercent || skill.teamDefBuffPct || skill.selfAtkBuffPct || skill.selfDefBuffPct) || skill.target === 'TEAM_ATK_BUFF' || skill.target === 'TEAM_DEF_BUFF',
            didAdvanceAction: util.advanceTeamPct > 0 || Boolean(skill.actionAdvanceAllyPct || skill.actionAdvanceTeamPct),
            didGrantDmgCut: Boolean(skill.teamDmgCutPct),
            didSpreadBuff: Boolean(skill.spreadBestAllyBuff),
            didGrantSpdBuff: Boolean(skill.teamSpdBuffPct || skill.selfSpdBuffPct),
            lastShieldAmount: Math.round(actor.maxHp * ((skill.teamShieldPct || skill.selfShieldPct || 20) / 100) * (1 + (actor.relicBonuses?.shieldStrengthPct || 0) / 100)),
            adapter: BATTLE_UNIT_ADAPTER,
            state: relicTriggerRef.current,
          });
          latest = postActionRelic.units;
          postActionRelic.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
          postActionRelic.logs.forEach((l) => pushLog(l));

          // 2-Pc AP Bonus Chance (OOO / Kabuto) on AP-generating skills
          if ((actor.relicBonuses?.bonusApChancePct || 0) > 0 && (skill.apDelta ?? 0) > 0 && Math.random() < (actor.relicBonuses!.bonusApChancePct || 0) / 100) {
            updateTeamAp(teamApRef.current + 1);
            spawnPopup(actor.uid, '+1 BONUS AP!', 'buff');
          }

          unitsRef.current = latest;
          setUnits([...latest]);

        window.setTimeout(() => {
          if (battleStateRef.current !== 'FIGHTING') return;
          unitsRef.current = unitsRef.current.map((u) =>
            u.side === 'ENEMY' && u.anim === 'DAMAGE' && u.hp > 0 ? { ...u, anim: 'IDLE' } : u
          );
          setUnits([...unitsRef.current]);
        }, 440);

        const remainingEnemies = latest.filter((u) => u.side === 'ENEMY' && u.hp > 0);
        if (remainingEnemies.length === 0) {
          window.setTimeout(() => finishBattle('VICTORY'), 520);
        }
      }, contactDelay);

        timerRef.current = window.setTimeout(() => {
          if (unitsRef.current.some((u) => u.side === 'ENEMY' && u.hp > 0)) {
            nextTurnCallback();
          }
        }, turnEndDelay);
      };

      unitsRef.current = currentUnits;
      setUnits([...currentUnits]);

      if (isCinematicUlt) {
        const aliveEnemies = currentUnits.filter((u) => u.side === 'ENEMY' && u.hp > 0);
        const pickedTargets =
          skill.target === 'ALL_ENEMIES'
            ? aliveEnemies.slice(0, 3)
            : aliveEnemies.length > 0
              ? [[...aliveEnemies].sort((a, b) => a.hp - b.hp)[0]]
              : [];
        const targetEnemies: UltimateTargetEnemy[] = pickedTargets.map((u) => ({
          name: u.name,
          enemyDef: u.enemyDef,
          charDef: u.charDef,
          formMode: u.formMode,
        }));
        const targetUids = pickedTargets.map((u) => u.uid);
        const actorForm = actor.formMode || 'BASE';
        const explosionVariant: 'BASE' | 'MUTEKI' | 'ZEZTZ' =
          charDef.id === 'PR-L01'
            ? 'ZEZTZ'
            : charDef.id === 'PR-020M' || (charDef.id === 'PR-020' && actorForm === 'FINAL')
              ? 'MUTEKI'
              : 'BASE';
        const hasExternalExplosionTail =
          charDef.id === 'PR-L01' ||
          (charDef.id === 'PR-020' && actorForm !== 'FINAL') ||
          (charDef.id === 'PR-019' && actorForm !== 'FINAL') ||
          (charDef.id === 'PR-005' && actorForm !== 'FINAL') ||
          charDef.id === 'PR-011';

        setUltimateCutscene({
          charDef,
          formMode: actorForm,
          customImageUrl: actor.customImageUrl,
          skillName: displaySkillName,
          targetEnemies,
          targetUids,
          allowAudio: allowUltAudio,
          onDone: () => {
            setUltimateCutscene(null);
            if (battleStateRef.current !== 'FIGHTING') return;
            const s = speedRef.current;
            setUnitAnim(actor.uid, 'FINISHER', Math.round(560 / s));
            targetUids.forEach((uid) =>
              spawnBattleExplosion(uid, explosionVariant, attackPalette.primary, attackPalette.secondary)
            );
            if (isOffensiveSkill) {
              spawnArenaAttack(attackVfxType, attackPalette, 'HERO_TO_ENEMY');
            }
            if (allowUltAudio && !hasExternalExplosionTail) {
              soundFx.explosion();
            }
            triggerArenaImpact({
              shake: true,
              flash: 'amber',
            });
            resolveImpactAndAdvance(Math.round(140 / s), Math.round(780 / s));
          },
        });
      } else {
        resolveImpactAndAdvance(
          impactDelayMs,
          Math.round((actionType === 'BASIC' ? 880 : actionType === 'ULTIMATE' ? 1240 : 1080) / speedRef.current)
        );
      }
    },
    [finishBattle, pushLog, save.heroes, setUnitAnim, spawnArenaAttack, spawnAttackPhase, spawnBattleExplosion, spawnPopup, spawnVfx, triggerArenaImpact, triggerCutIn, updateTeamAp]
  );

  const executeEnemyTurn = useCallback(
    (actorUid: string, nextTurnCallback: () => void) => {
      const currentUnits = [...unitsRef.current];
      const actorIdx = currentUnits.findIndex((u) => u.uid === actorUid);
      if (actorIdx === -1 || currentUnits[actorIdx].hp <= 0 || !currentUnits[actorIdx].enemyDef) {
        nextTurnCallback();
        return;
      }

      let actor = { ...currentUnits[actorIdx] };
      const enemyDef = actor.enemyDef!;
      const enemyKit = resolveEnemyKit(enemyDef);
      const heroesAlive = currentUnits.filter((u) => u.side === 'HERO' && u.hp > 0);
      if (heroesAlive.length === 0) {
        finishBattle('DEFEAT');
        return;
      }

      // Start-of-turn Burn / Poison / Bleed DoT ticks on enemy
      let dotTotal = 0;
      const dotParts: string[] = [];
      if (actor.burnTurns > 0) {
        const burnDmg = Math.max(20, Math.round(actor.maxHp * (enemyDef.isBoss ? 0.035 : 0.07)));
        dotTotal += burnDmg;
        dotParts.push(`BURN -${burnDmg}`);
      }
      if (actor.poisonTurns > 0) {
        const pDmg = Math.max(15, Math.round(actor.maxHp * (enemyDef.isBoss ? 0.025 : 0.05)));
        dotTotal += pDmg;
        dotParts.push(`PSN -${pDmg}`);
      }
      if (actor.bleedTurns > 0) {
        const bDmg = Math.max(15, Math.round(actor.maxHp * (enemyDef.isBoss ? 0.025 : 0.045)));
        dotTotal += bDmg;
        dotParts.push(`BLD -${bDmg}`);
      }
      if (dotTotal > 0) {
        actor.hp = Math.max(0, actor.hp - dotTotal);
        spawnVfx(actor.uid, 'FLAME');
        spawnPopup(actor.uid, dotParts.join(' · '), 'damage');
        pushLog(`🔥 ${actor.name} โดนดาเมจต่อเนื่อง (${dotParts.join(', ')})`);
        if (actor.hp <= 0) {
          if (!actor.reviveUsed && (actor.revivePctOverride ?? 0) > 0) {
            const revHp = Math.max(60, Math.round(actor.maxHp * ((actor.revivePctOverride || 15) / 100)));
            actor.hp = revHp;
            actor.reviveUsed = true;
            spawnPopup(actor.uid, `REVIVE +${revHp}!`, 'heal');
          } else {
            currentUnits[actorIdx] = actor;
            unitsRef.current = currentUnits;
            setUnits([...currentUnits]);
            if (!currentUnits.some((u) => u.side === 'ENEMY' && u.hp > 0)) {
              window.setTimeout(() => finishBattle('VICTORY'), 460);
            } else {
              timerRef.current = window.setTimeout(nextTurnCallback, Math.round(420 / speedRef.current));
            }
            return;
          }
        }
      }

      // Passive HoT / System Restore (Dark Kiva 4% HP, Ark-Zero 4% HP + Cleanse 1) & Energy Regen (Greeed)
      if (enemyKit.passive.hpRegenPct && actor.hp < actor.maxHp) {
        const rHeal = Math.max(15, Math.round(actor.maxHp * (enemyKit.passive.hpRegenPct / 100)));
        actor.hp = Math.min(actor.maxHp, actor.hp + rHeal);
        spawnPopup(actor.uid, `+${rHeal} REGEN`, 'heal');
      }
      if (actor.regenTurns > 0) {
        if (actor.hp < actor.maxHp) {
          const rHeal = Math.max(12, Math.round(actor.maxHp * (actor.regenPct / 100)));
          actor.hp = Math.min(actor.maxHp, actor.hp + rHeal);
          spawnPopup(actor.uid, `+${rHeal} HoT`, 'heal');
        }
        actor.regenTurns -= 1;
        if (actor.regenTurns === 0) actor.regenPct = 0;
      }
      if (enemyKit.passive.systemRestore) {
        const sr = enemyKit.passive.systemRestore;
        if (actor.hp < actor.maxHp) {
          const sHeal = Math.max(15, Math.round(actor.maxHp * (sr.healPct / 100)));
          actor.hp = Math.min(actor.maxHp, actor.hp + sHeal);
          spawnPopup(actor.uid, `RESTORE +${sHeal}`, 'heal');
        }
        const cl = cleanseTrackers(actor, sr.cleanseCount, (u) => ({ ...u, defDebuffPercent: 0, defDebuffTurns: 0 }));
        if (cl.removed > 0) actor = cl.next;
      }
      if (actor.energyRegenTurns > 0) {
        actor.energy = Math.min(100, actor.energy + actor.energyRegenAmt);
        actor.energyRegenTurns -= 1;
        if (actor.energyRegenTurns === 0) actor.energyRegenAmt = 0;
      }
      // Evolto Cobra stacking power passive
      if (enemyKit.passive.stackPowerPerTurn) {
        const sp = enemyKit.passive.stackPowerPerTurn;
        if (actor.enemyPowerStacks < sp.maxStacks) {
          actor.enemyPowerStacks += 1;
          spawnPopup(actor.uid, `POWER x${actor.enemyPowerStacks}`, 'buff');
        }
      }

      const wasSilenced = actor.silenceTurns > 0;
      if (wasSilenced) {
        spawnPopup(actor.uid, 'SILENCED', 'damage');
      }

      // Choose action: ULTIMATE (EN>=100) > ACTIVE (CD<=0) > BASIC
      const canUseUlt = !wasSilenced && Boolean(enemyKit.ultimate) && actor.energy >= 100;
      const canUseActive = !wasSilenced && !canUseUlt && Boolean(enemyKit.active) && actor.skillCooldown <= 0;
      const chosenSkill = canUseUlt
        ? enemyKit.ultimate!
        : canUseActive
          ? enemyKit.active!
          : enemyKit.basic;
      const actionSlot = chosenSkill.slot;

      // Compute effective enemy ATK including 6-System buffs & passives
      const otherAliveEnemies = currentUnits.filter((u) => u.side === 'ENEMY' && u.uid !== actor.uid && u.hp > 0).length;
      const passiveAtkBonusPct =
        (enemyKit.passive.stackAtkPerAliveAllyPct || 0) * otherAliveEnemies +
        (enemyKit.passive.powerUpAtkPct || 0) +
        (enemyKit.passive.blazeAuraAtkPct || 0) +
        (enemyKit.passive.stackPowerPerTurn ? enemyKit.passive.stackPowerPerTurn.atkPct * actor.enemyPowerStacks : 0);
      const effEnemyAtk = Math.round(
        actor.atk *
          Math.max(
            0.45,
            1 +
              ((actor.atkBuffTurns > 0 ? actor.atkBuffPercent : 0) +
                passiveAtkBonusPct -
                (actor.atkDebuffTurns > 0 ? actor.atkDebuffPct : 0)) /
                100
          )
      );

      if (actionSlot === 'ULTIMATE') {
        actor.energy = 0;
        actor.skillCooldown = Math.max(0, actor.skillCooldown - 1);
      } else if (actionSlot === 'ACTIVE') {
        actor.energy = Math.min(100, actor.energy + 22);
        actor.skillCooldown = chosenSkill.cooldownTurns ?? 2;
      } else {
        actor.energy = Math.min(100, actor.energy + 28);
        if (actor.skillCooldown > 0) actor.skillCooldown -= 1;
      }

      // Decay enemy own buff/debuff timers (skip permanent debuffImmunity >= 50)
      if (actor.atkBuffTurns > 0) {
        actor.atkBuffTurns -= 1;
        if (actor.atkBuffTurns === 0) actor.atkBuffPercent = 0;
      }
      if (actor.defBuffTurns > 0) {
        actor.defBuffTurns -= 1;
        if (actor.defBuffTurns === 0) actor.defBuffPercent = 0;
      }
      if (actor.spdBuffTurns > 0) {
        actor.spdBuffTurns -= 1;
        if (actor.spdBuffTurns === 0) actor.spdBuffPct = 0;
      }
      if (actor.defDebuffTurns > 0) {
        actor.defDebuffTurns -= 1;
        if (actor.defDebuffTurns === 0) actor.defDebuffPercent = 0;
      }
      if (actor.immunityTurns > 0 && actor.immunityTurns < 50) {
        actor.immunityTurns -= 1;
      }
      actor = decayExtendedTrackers(actor);

      // Apply immediate self-utility flags on cast
      if (chosenSkill.cleanseSelf) {
        const cl = cleanseTrackers(actor, 'ALL', (u) => ({ ...u, defDebuffPercent: 0, defDebuffTurns: 0 }));
        actor = cl.next;
        spawnPopup(actor.uid, 'CLEANSE!', 'buff');
      }
      if (chosenSkill.healSelfPct && chosenSkill.healSelfPct > 0) {
        const hAmt = Math.round(actor.maxHp * (chosenSkill.healSelfPct / 100));
        actor.hp = Math.min(actor.maxHp, actor.hp + hAmt);
        spawnPopup(actor.uid, `+${hAmt} HP`, 'heal');
      }
      if (chosenSkill.selfShieldPct && chosenSkill.selfShieldPct > 0) {
        const sAmt = Math.round(actor.maxHp * (chosenSkill.selfShieldPct / 100));
        actor.shieldHp = Math.min(Math.round(actor.maxHp * 0.65), Math.max(actor.shieldHp, sAmt));
        actor.maxShieldHp = Math.max(actor.maxShieldHp, actor.shieldHp);
        spawnPopup(actor.uid, `SHLD +${sAmt}`, 'buff');
      }
      if (chosenSkill.selfReflectPct && chosenSkill.selfReflectPct > 0) {
        actor.reflectPct = Math.max(actor.reflectPct, chosenSkill.selfReflectPct);
        actor.reflectTurns = Math.max(actor.reflectTurns, chosenSkill.selfReflectTurns || 2);
        spawnPopup(actor.uid, `REFLECT ${chosenSkill.selfReflectPct}%`, 'buff');
      }
      currentUnits[actorIdx] = actor;

      const enemyAtkPalette = resolveRiderAttackPalette(null, 'BASE', enemyDef.element);
      const enemyAtkType: AttackVfxType =
        actionSlot === 'ULTIMATE'
          ? 'SPECIAL_ATTACK'
          : actionSlot === 'ACTIVE'
            ? 'SKILL_ATTACK'
            : 'NORMAL_ATTACK';

      const isEvoltoApex = isEvoltoBlackHoleBoss(enemyDef);
      const shouldPlayEvoltoCutscene =
        isEvoltoApex && actionSlot === 'ULTIMATE' && !evoltoUltShownRef.current && !isBackgroundRef.current;

      setUnitAnim(actor.uid, actionSlot === 'ULTIMATE' ? (isEvoltoApex ? 'FINISHER' : 'SKILL') : actionSlot === 'ACTIVE' ? 'SKILL' : 'ATTACK', 600);
      if (chosenSkill.multiplier > 0) {
        spawnAttackPhase(actor.uid, enemyAtkType, enemyAtkPalette, 'START', true);
      } else {
        spawnVfx(actor.uid, 'SHIELD');
      }
      if (!shouldPlayEvoltoCutscene) {
        if (!isBackgroundRef.current) {
          if (chosenSkill.multiplier > 0) soundFx.attack();
          else soundFx.buff('sfx');
        }
        if (actionSlot !== 'BASIC' && chosenSkill.multiplier > 0) {
          spawnArenaAttack(enemyAtkType, enemyAtkPalette, 'ENEMY_TO_HERO');
          triggerArenaImpact({
            shake: enemyDef.isBoss || actionSlot === 'ULTIMATE',
            flash: actionSlot === 'ULTIMATE' ? 'crimson' : undefined,
          });
        }
      }

      const resolveEnemyHit = () => {
        if (battleStateRef.current !== 'FIGHTING') return;
        let latest = [...unitsRef.current];
        const liveActorIdx = latest.findIndex((u) => u.uid === actor.uid);
        const liveActor = liveActorIdx !== -1 ? latest[liveActorIdx] : actor;

        // 1. Apply allyBuffs (SELF or ALL_ALLIES)
        if (chosenSkill.allyBuffs && chosenSkill.allyBuffs.length > 0) {
          chosenSkill.allyBuffs.forEach((b) => {
            if (b.target === 'SELF') {
              const idxSelf = latest.findIndex((u) => u.uid === actor.uid);
              if (idxSelf !== -1 && latest[idxSelf].hp > 0) {
                const res = applyEnemyBuffEntry(latest[idxSelf], b);
                latest[idxSelf] = res.next;
                spawnPopup(latest[idxSelf].uid, res.tag, 'buff');
              }
            } else {
              latest = latest.map((u) => {
                if (u.side === 'ENEMY' && u.hp > 0) {
                  const res = applyEnemyBuffEntry(u, b);
                  spawnPopup(u.uid, res.tag, 'buff');
                  return res.next;
                }
                return u;
              });
            }
          });
        }

        // 2. Action Order manipulation (selfActionAdvance / teamActionAdvance)
        if (chosenSkill.selfActionAdvance) {
          pendingBonusTurnUidRef.current = actor.uid;
          spawnPopup(actor.uid, 'ACTION UP!', 'buff');
        }
        if (chosenSkill.teamActionAdvance) {
          const reordered = reorderUidOrderAdvanceTeam(
            turnOrderRef.current,
            turnCursorRef.current.idx,
            latest,
            'ENEMY'
          );
          turnOrderRef.current = reordered;
          setTurnOrder(reordered);
          spawnPopup(actor.uid, 'TEAM ADVANCE!', 'buff');
        }

        // 3. Pick hero targets
        const aliveHeroes = latest.filter((u) => u.side === 'HERO' && u.hp > 0);
        if (aliveHeroes.length === 0) return;

        const tauntingHeroes = aliveHeroes.filter((u) => u.tauntTurns > 0);
        let pickedTargets: BattleUnit[] = [];
        if (chosenSkill.target === 'ALL') {
          pickedTargets = aliveHeroes;
        } else if (chosenSkill.target === 'TWO') {
          const pool = [...aliveHeroes].sort(() => Math.random() - 0.5);
          pickedTargets = pool.slice(0, Math.min(2, pool.length));
        } else if (chosenSkill.target === 'LOWEST_HP_HERO') {
          pickedTargets = [[...aliveHeroes].sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp))[0]];
        } else if (chosenSkill.target === 'HIGHEST_ATK_HERO') {
          pickedTargets = [[...aliveHeroes].sort((a, b) => b.atk - a.atk)[0]];
        } else if (chosenSkill.target === 'SINGLE') {
          const pool = tauntingHeroes.length > 0 ? tauntingHeroes : aliveHeroes;
          pickedTargets = [pool[Math.floor(Math.random() * pool.length)]];
        }

        // 4. Steal buffs/shields to self Energy Barrier (Evolto Ultimate Planet Devourer)
        if (chosenSkill.stealBuffsToShield) {
          let stolenCount = 0;
          latest = latest.map((u) => {
            if (u.side === 'HERO' && u.hp > 0 && u.invincibleTurns <= 0) {
              const disp = dispelTrackers(
                u,
                2,
                (x) => ({ ...x, atkBuffPercent: 0, atkBuffTurns: 0 }),
                (x) => ({ ...x, defBuffPercent: 0, defBuffTurns: 0 })
              );
              if (disp.removed > 0) {
                stolenCount += disp.removed;
                spawnPopup(u.uid, `STOLEN x${disp.removed}`, 'damage');
              }
              return disp.next;
            }
            return u;
          });
          if (liveActorIdx !== -1 && stolenCount > 0) {
            const extraShd = Math.round(latest[liveActorIdx].maxHp * Math.min(0.45, 0.12 * stolenCount));
            latest[liveActorIdx] = {
              ...latest[liveActorIdx],
              shieldHp: Math.min(Math.round(latest[liveActorIdx].maxHp * 0.65), Math.max(latest[liveActorIdx].shieldHp, extraShd)),
              maxShieldHp: Math.max(latest[liveActorIdx].maxShieldHp, extraShd),
            };
            spawnPopup(actor.uid, `STEAL +${extraShd} SHD`, 'buff');
          }
          pushLog(`🌀 ${actor.name} ใช้ ${chosenSkill.name} ดูดบัฟและโล่ทีมผู้เล่น (${stolenCount} อย่าง)!`);
        }

        // 5. Resolve per-target skill effects & damage
        let totalLifesteal = 0;
        let killedHero = false;

        // Per-hero debuff count bonus (Jyao Cursed Festival)
        const totalHeroDebuffs = latest
          .filter((u) => u.side === 'HERO' && u.hp > 0)
          .reduce((sum, u) => sum + countUnitDebuffs(u), 0);

        pickedTargets.forEach((picked) => {
          const tIdx = latest.findIndex((u) => u.uid === picked.uid);
          if (tIdx === -1 || latest[tIdx].hp <= 0) return;
          const heroTarget = latest[tIdx];

          // Utility-only offensive target (e.g., Cronus PAUSE, Tigre Solar Roar, Storious Grimoire Ward)
          if (chosenSkill.multiplier <= 0) {
            if (chosenSkill.debuffs && chosenSkill.debuffs.length > 0) {
              const debRes = applyEnemyDebuffsToHero(heroTarget, chosenSkill.debuffs);
              latest[tIdx] = debRes.next;
              if (debRes.tags.length > 0) {
                spawnPopup(heroTarget.uid, debRes.tags.join(' · '), debRes.blocked ? 'buff' : 'damage');
              }
            }
            return;
          }

          const aliveHeroesList = latest.filter((u) => u.side === 'HERO' && u.hp > 0);
          const teamAuras = computeTeamAuraSummary(aliveHeroesList);
          const targetProfile = heroTarget.charDef
            ? resolveRiderBuffProfile(heroTarget.charDef, heroTarget.formMode || 'BASE')
            : null;

          if (heroTarget.invincibleTurns > 0) {
            latest[tIdx] = {
              ...heroTarget,
              energy: Math.min(100, heroTarget.energy + 10),
              anim: 'DAMAGE',
            };
            if (!isBackgroundRef.current) soundFx.buff('sfx');
            spawnVfx(heroTarget.uid, 'SHIELD');
            spawnPopup(heroTarget.uid, 'INVINCIBLE! 0 DMG', 'buff');
            pushLog(`★ ${actor.name} โจมตี ${heroTarget.name} ไม่เข้า! (MUTEKI 0 DMG)`);
            return;
          }

          // Compute conditional bonus multipliers
          let condBonus = 0;
          if (chosenSkill.bonusVsLowHp && (heroTarget.hp / Math.max(1, heroTarget.maxHp)) * 100 < chosenSkill.bonusVsLowHp.thresholdPct) {
            condBonus += chosenSkill.bonusVsLowHp.bonusPct / 100;
          }
          if (chosenSkill.bonusVsElement && heroTarget.charDef?.element === chosenSkill.bonusVsElement.element) {
            condBonus += chosenSkill.bonusVsElement.bonusPct / 100;
          }
          if (chosenSkill.bonusIfPoisonedPct && heroTarget.poisonTurns > 0) {
            condBonus += chosenSkill.bonusIfPoisonedPct / 100;
          }
          if (chosenSkill.bonusPerHeroDebuffPct && totalHeroDebuffs > 0) {
            condBonus += Math.min(0.5, (chosenSkill.bonusPerHeroDebuffPct * totalHeroDebuffs) / 100);
          }
          const targetIsDebuffed = countUnitDebuffs(heroTarget) > 0;
          if (enemyKit.passive.bonusDmgVsDebuffedPct && targetIsDebuffed) {
            condBonus += enemyKit.passive.bonusDmgVsDebuffedPct / 100;
          }
          if (heroTarget.vulnTurns > 0 && heroTarget.vulnPct > 0) {
            condBonus += heroTarget.vulnPct / 100;
          }

          const isEnemyCrit = Boolean(chosenSkill.alwaysCritIfTargetDebuffed && targetIsDebuffed);
          const critMult = isEnemyCrit ? 1.45 : 1;

          const effDef =
            heroTarget.def *
            Math.max(0.4, 1 + (heroTarget.defBuffPercent + teamAuras.defPct) / 100);
          const passiveDmgCut =
            (targetProfile?.passive === 'IRON_BODY' ? 0.12 : 0) +
            teamAuras.dmgReductionPct / 100 +
            (heroTarget.dmgCutTurns > 0 ? heroTarget.dmgCutPct / 100 : 0) +
            (enemyDef.isBoss ? (heroTarget.relicBonuses?.bossDmgCutPct || 0) / 100 : 0) +
            ((heroTarget.tauntTurns > 0 || heroTarget.shieldHp > 0) && has4PcSet(heroTarget.relic4PcSets, 'ryuki-dragvisor') ? 0.1 : 0);

          // Split AoE/MULTI slightly so total team pressure feels fair & faithful to 6-System multipliers
          const perTargetScale =
            chosenSkill.target === 'ALL'
              ? 0.52
              : chosenSkill.target === 'TWO'
                ? 0.65
                : 1.0;

          const enemyDmgRes = computeFinalElementalDamage({
            atk: effEnemyAtk,
            skillMult: chosenSkill.multiplier * perTargetScale,
            defenderDef: effDef,
            defDebuffPct: heroTarget.defDebuffPercent || 0,
            ignoreDefPct: chosenSkill.ignoreDefPct || 0,
            attackerElement: enemyDef.element,
            defenderElement: heroTarget.charDef?.element,
            critMult,
            extraMult: Math.max(0.35, 1 - passiveDmgCut) * (1 + condBonus),
            minDamageFloor: 18,
          });
          const dmg = enemyDmgRes.damage;
          const ignoreShdPct = chosenSkill.ignoreShieldPct || 0;
          const shieldableDmg = ignoreShdPct > 0 ? Math.round(dmg * (1 - ignoreShdPct / 100)) : dmg;
          const bypassDmg = dmg - shieldableDmg;
          const shieldResult = applyShieldDamageAbsorption(heroTarget.shieldHp, shieldableDmg);
          const totalHpDmg = shieldResult.remainingDmg + bypassDmg;
          const gaugeGuardBonusEn = heroTarget.gaugeGuard && shieldResult.absorbed > 0 ? 10 : 0;
          let nextHp = Math.max(0, heroTarget.hp - totalHpDmg);

          let updatedHero: BattleUnit = {
            ...heroTarget,
            hp: nextHp,
            shieldHp: shieldResult.nextShieldHp,
            gaugeGuard: shieldResult.nextShieldHp > 0 ? heroTarget.gaugeGuard : false,
            energy: Math.min(100, heroTarget.energy + (shieldResult.absorbed > 0 ? 22 : 15) + gaugeGuardBonusEn),
            anim: 'DAMAGE',
          };

          // Dispel hero buffs if skill specifies
          const extraTags: string[] = [];
          if (chosenSkill.dispelTargetBuffs) {
            const disp = dispelTrackers(
              updatedHero,
              chosenSkill.dispelTargetBuffs,
              (x) => ({ ...x, atkBuffPercent: 0, atkBuffTurns: 0 }),
              (x) => ({ ...x, defBuffPercent: 0, defBuffTurns: 0 })
            );
            updatedHero = disp.next;
            if (disp.removed > 0) extraTags.push(`DISPEL x${disp.removed}`);
          }

          // Apply debuffs from enemy skill
          if (chosenSkill.debuffs && chosenSkill.debuffs.length > 0 && updatedHero.hp > 0) {
            const debRes = applyEnemyDebuffsToHero(updatedHero, chosenSkill.debuffs);
            updatedHero = debRes.next;
            extraTags.push(...debRes.tags);
          }

          if (chosenSkill.lifestealPct && chosenSkill.lifestealPct > 0) {
            totalLifesteal += Math.round((totalHpDmg * chosenSkill.lifestealPct) / 100);
          }

          if (!isBackgroundRef.current) soundFx.hit();
          const hitTagSuffix = extraTags.length > 0 ? ` ${extraTags[0]}` : '';
          const critPrefix = isEnemyCrit ? 'CRIT! ' : '';
          const hitsTag = chosenSkill.hits && chosenSkill.hits > 1 ? ` x${chosenSkill.hits}` : '';
          if (shieldResult.absorbed > 0 && totalHpDmg === 0) {
            spawnVfx(heroTarget.uid, 'SHIELD');
            spawnPopup(
              heroTarget.uid,
              gaugeGuardBonusEn > 0
                ? `GUARD -${shieldResult.absorbed} +10 EN${hitTagSuffix}`
                : `SHIELD -${shieldResult.absorbed}${hitTagSuffix}`,
              'buff'
            );
          } else {
            spawnAttackPhase(heroTarget.uid, enemyAtkType, enemyAtkPalette, 'IMPACT_END', true);
            spawnPopup(
              heroTarget.uid,
              shieldResult.absorbed > 0
                ? `${critPrefix}-${totalHpDmg}${hitsTag} (SHLD-${shieldResult.absorbed})${hitTagSuffix}`
                : `${critPrefix}-${totalHpDmg}${hitsTag}${hitTagSuffix}`,
              isEnemyCrit ? 'crit' : 'damage'
            );
          }

          // Extra Life buff (Ghost Ultimate)
          if (nextHp === 0 && updatedHero.extraLife) {
            const reviveHp = Math.max(60, Math.round(updatedHero.maxHp * 0.4));
            nextHp = reviveHp;
            updatedHero = {
              ...updatedHero,
              hp: reviveHp,
              extraLife: false,
              immunityTurns: Math.max(updatedHero.immunityTurns, 1),
            };
            if (!isBackgroundRef.current) soundFx.buff('sfx');
            spawnVfx(heroTarget.uid, 'SHIELD');
            spawnPopup(heroTarget.uid, `EXTRA LIFE +${reviveHp}!`, 'heal');
            pushLog(`✦ EXTRA LIFE: ${heroTarget.name} รอดตายและคืนชีพ (+${reviveHp} HP)!`);
          }

          // Passive 1: Auto-Revive (FINAL_FORM_REVIVE)
          if (nextHp === 0 && !updatedHero.reviveUsed && targetProfile?.passive === 'FINAL_FORM_REVIVE') {
            const reviveHp = Math.max(60, Math.round(updatedHero.maxHp * 0.35));
            nextHp = reviveHp;
            updatedHero = {
              ...updatedHero,
              hp: reviveHp,
              reviveUsed: true,
              immunityTurns: Math.max(updatedHero.immunityTurns, 1),
              energy: Math.min(100, updatedHero.energy + 30),
            };
            if (!isBackgroundRef.current) soundFx.buff('sfx');
            spawnVfx(heroTarget.uid, 'SHIELD');
            spawnPopup(heroTarget.uid, `AUTO-REVIVE +${reviveHp}!`, 'heal');
            pushLog(`★ PASSIVE: ${heroTarget.name} คืนชีพอัตโนมัติ (+${reviveHp} HP & +30 EN)!`);
          }

          if (nextHp === 0) killedHero = true;

          const aIdx = latest.findIndex((u) => u.uid === actor.uid);

          // Reflect Barrier (Mao Prism Barrier)
          if (heroTarget.reflectTurns > 0 && heroTarget.reflectPct > 0 && dmg > 0 && aIdx !== -1 && latest[aIdx].hp > 0) {
            const reflectDmg = Math.max(15, Math.round((dmg * heroTarget.reflectPct) / 100));
            latest[aIdx] = {
              ...latest[aIdx],
              hp: Math.max(0, latest[aIdx].hp - reflectDmg),
              anim: 'DAMAGE',
            };
            heroDamageRef.current[heroTarget.uid] = (heroDamageRef.current[heroTarget.uid] || 0) + reflectDmg;
            spawnPopup(actor.uid, `REFLECT -${reflectDmg}`, 'damage');
          }

          // Counter Stance (Kabuto Ult guaranteed) or Passive Rider Counter (35%)
          const guaranteedCounter = updatedHero.counterTurns > 0;
          const passiveCounter = !guaranteedCounter && targetProfile?.passive === 'RIDER_COUNTER' && Math.random() < 0.35;
          if (nextHp > 0 && (guaranteedCounter || passiveCounter) && aIdx !== -1 && latest[aIdx].hp > 0) {
            const counterBonusMult = 1 + (updatedHero.relicBonuses?.counterDmgPct || 0) / 100;
            const counterDmg = Math.max(30, Math.round(updatedHero.atk * (guaranteedCounter ? 1.0 : 0.55) * counterBonusMult));
            latest[aIdx] = {
              ...latest[aIdx],
              hp: Math.max(0, latest[aIdx].hp - counterDmg),
              anim: 'DAMAGE',
            };
            heroDamageRef.current[heroTarget.uid] = (heroDamageRef.current[heroTarget.uid] || 0) + counterDmg;
            const counterPal = resolveRiderAttackPalette(heroTarget.charDef, heroTarget.formMode || 'BASE');
            spawnAttackPhase(actor.uid, 'CRITICAL_HIT', counterPal, 'IMPACT_END');
            if (heroTarget.charDef?.id === 'PR-005') {
              spawnVfx(actor.uid, 'OOO_TORA_CLAW');
            }
            spawnPopup(actor.uid, `COUNTER -${counterDmg}`, 'crit');
            pushLog(`⚡ ${guaranteedCounter ? 'COUNTER' : 'PASSIVE COUNTER'}: ${heroTarget.name} สวนกลับ ${actor.name} (-${counterDmg})!`);
          }

          // On-hit defensive 4-Pc Relic triggers (Mao Cristal, Zeztz, Ghost)
          if (aIdx !== -1) {
            const defRelic = applyOnHitRelicDefenses({
              defender: updatedHero,
              attacker: latest[aIdx],
              shieldWasHit: shieldResult.absorbed > 0,
              state: relicTriggerRef.current,
            });
            updatedHero = defRelic.nextDefender;
            latest[aIdx] = defRelic.nextAttacker;
            if (defRelic.crystalCounterDmg > 0) {
              heroDamageRef.current[heroTarget.uid] = (heroDamageRef.current[heroTarget.uid] || 0) + defRelic.crystalCounterDmg;
            }
            defRelic.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
          }

          latest[tIdx] = updatedHero;
        });

        // Apply lifesteal & on-kill ATK Up (Gurongi)
        const aIdxEnd = latest.findIndex((u) => u.uid === actor.uid);
        if (aIdxEnd !== -1 && latest[aIdxEnd].hp > 0) {
          if (totalLifesteal > 0) {
            latest[aIdxEnd] = {
              ...latest[aIdxEnd],
              hp: Math.min(latest[aIdxEnd].maxHp, latest[aIdxEnd].hp + totalLifesteal),
            };
            spawnPopup(actor.uid, `+${totalLifesteal} DRAIN`, 'heal');
          }
          if (killedHero && enemyKit.passive.atkUpOnKill) {
            const ak = enemyKit.passive.atkUpOnKill;
            latest[aIdxEnd] = {
              ...latest[aIdxEnd],
              atkBuffPercent: Math.max(latest[aIdxEnd].atkBuffPercent, ak.pct),
              atkBuffTurns: Math.max(latest[aIdxEnd].atkBuffTurns, ak.turns),
            };
            spawnPopup(actor.uid, `FRENZY ATK+${ak.pct}%!`, 'buff');
          }
        }

        if (chosenSkill.multiplier > 0) {
          pushLog(
            `${actor.name} ใช้ ${chosenSkill.name} (${actionSlot}) ใส่ ${
              pickedTargets.length > 1 ? `ทีมผู้เล่น ${pickedTargets.length} คน` : pickedTargets[0]?.name || 'เป้าหมาย'
            }`
          );
        } else {
          pushLog(`${actor.name} ใช้ ${chosenSkill.name} (${actionSlot})`);
        }

        unitsRef.current = latest;
        setUnits([...latest]);

        window.setTimeout(() => {
          if (battleStateRef.current !== 'FIGHTING') return;
          unitsRef.current = unitsRef.current.map((u) =>
            u.anim === 'DAMAGE' && u.hp > 0 ? { ...u, anim: 'IDLE' } : u
          );
          setUnits([...unitsRef.current]);
        }, 440);

        const remainingEnemies = latest.filter((u) => u.side === 'ENEMY' && u.hp > 0);
        const remainingHeroes = latest.filter((u) => u.side === 'HERO' && u.hp > 0);
        if (remainingEnemies.length === 0) {
          window.setTimeout(() => finishBattle('VICTORY'), 520);
        } else if (remainingHeroes.length === 0) {
          window.setTimeout(() => finishBattle('DEFEAT'), 520);
        }
        void liveActor;
      };

      unitsRef.current = currentUnits;
      setUnits([...currentUnits]);

      if (shouldPlayEvoltoCutscene) {
        evoltoUltShownRef.current = true;
        const primaryHero = heroesAlive[0];
        setEvoltoCutscene({
          bossName: actor.name,
          skillName: chosenSkill.name.toUpperCase(),
          enemyDef,
          targetHeroes: [
            {
              name: primaryHero.name,
              charDef: primaryHero.charDef,
              formMode: primaryHero.formMode,
              customImageUrl: primaryHero.customImageUrl,
            },
          ],
          onDone: () => {
            setEvoltoCutscene(null);
            if (battleStateRef.current !== 'FIGHTING') return;
            spawnArenaAttack(enemyAtkType, enemyAtkPalette, 'ENEMY_TO_HERO');
            triggerArenaImpact({ shake: true, flash: 'crimson' });
            resolveEnemyHit();
            timerRef.current = window.setTimeout(() => {
              if (
                unitsRef.current.some((u) => u.side === 'HERO' && u.hp > 0) &&
                unitsRef.current.some((u) => u.side === 'ENEMY' && u.hp > 0)
              ) {
                nextTurnCallback();
              }
            }, Math.round(760 / speedRef.current));
          },
        });
      } else {
        window.setTimeout(resolveEnemyHit, 220);
        timerRef.current = window.setTimeout(() => {
          if (
            unitsRef.current.some((u) => u.side === 'HERO' && u.hp > 0) &&
            unitsRef.current.some((u) => u.side === 'ENEMY' && u.hp > 0)
          ) {
            nextTurnCallback();
          }
        }, Math.round(840 / speedRef.current));
      }
    },
    [finishBattle, pushLog, setUnitAnim, spawnArenaAttack, spawnAttackPhase, spawnPopup, spawnVfx, triggerArenaImpact]
  );

  const chooseAutoAction = useCallback((hero: BattleUnit): HeroActionType => {
    if (hero.silenceTurns > 0) return 'BASIC';
    if (hero.energy >= 100) return 'ULTIMATE';
    const activeCost = hero.charDef
      ? getActiveSkillApCost(getEffectiveSkills(hero.charDef, hero.formMode || 'BASE').activeSkill)
      : 1;
    if (hero.skillCooldown <= 0 && teamApRef.current >= activeCost) return 'ACTIVE';
    return 'BASIC';
  }, []);

  const stepTurn = useCallback(
    (idx: number, currentRound: number) => {
      timerRef.current = null;
      if (battleStateRef.current !== 'FIGHTING') return;
      if (isPausedRef.current || isOverlayRef.current) {
        turnCursorRef.current = { idx, round: currentRound };
        return;
      }

      // Execute pending bonus / extra turn (Faiz Accel Mode, Zi-O Clock Reset) without shifting index
      if (pendingBonusTurnUidRef.current) {
        const bonusUid = pendingBonusTurnUidRef.current;
        pendingBonusTurnUidRef.current = null;
        const bonusUnit = unitsRef.current.find((u) => u.uid === bonusUid && u.hp > 0);
        if (bonusUnit) {
          const resumeRegular = () => stepTurn(idx, currentRound);
          const bonusOrderIdx = turnOrderRef.current.indexOf(bonusUid);
          if (bonusOrderIdx >= 0) setActiveTurnIdx(bonusOrderIdx);
          if (bonusUnit.side === 'HERO') {
            if (autoBattleRef.current) {
              const action = chooseAutoAction(bonusUnit);
              timerRef.current = window.setTimeout(() => {
                executeHeroAction(bonusUnit.uid, action, resumeRegular);
              }, Math.round(280 / speedRef.current));
            } else {
              manualAdvanceRef.current = resumeRegular;
              setWaitingManualHeroUid(bonusUnit.uid);
            }
          } else {
            timerRef.current = window.setTimeout(() => {
              executeEnemyTurn(bonusUnit.uid, resumeRegular);
            }, Math.round(280 / speedRef.current));
          }
          return;
        }
      }

      let order = turnOrderRef.current;
      if (order.length === 0) return;

      let nextIdx = idx;
      let nextRound = currentRound;
      let foundUnit: BattleUnit | undefined;

      for (let attempts = 0; attempts < order.length; attempts++) {
        if (nextIdx >= order.length) {
          nextIdx = 0;
          nextRound += 1;
          // Live SPD re-sort at the start of a new round (includes enemy Accel Aura)
          const liveSnapshot = unitsRef.current;
          const resorted = [...liveSnapshot]
            .filter((u) => u.hp > 0)
            .sort((a, b) => getLiveUnitSpd(b, liveSnapshot) - getLiveUnitSpd(a, liveSnapshot))
            .map((u) => u.uid);
          if (resorted.length === 0) return;
          order = resorted;
          turnOrderRef.current = resorted;
          setTurnOrder(resorted);
        }
        const uid = order[nextIdx];
        const candidate = unitsRef.current.find((u) => u.uid === uid && u.hp > 0);
        if (candidate) {
          foundUnit = candidate;
          break;
        }
        nextIdx += 1;
      }

      if (!foundUnit) return;

      if (nextRound > currentRound) {
        updateTeamAp(Math.min(MAX_TEAM_AP, Math.max(START_TEAM_AP, teamApRef.current + 2)));
        let scoutTriggered = false;
        unitsRef.current = unitsRef.current.map((u) => {
          if (u.side === 'HERO' && u.hp > 0 && u.charDef?.id === 'PR-L01') {
            scoutTriggered = true;
            spawnPopup(u.uid, '+10 EN (Scout)', 'buff');
            return { ...u, energy: Math.min(100, u.energy + 10) };
          }
          return u;
        });
        if (scoutTriggered) setUnits([...unitsRef.current]);
        pushLog(
          `◆ Wave ${nextRound}: Team AP (${teamApRef.current}/${MAX_TEAM_AP})${
            scoutTriggered ? ' · Dream Scout +10 Energy' : ''
          }`
        );
      }

      setActiveTurnIdx(nextIdx);
      setRoundNum(nextRound);
      turnCursorRef.current = { idx: nextIdx, round: nextRound };

      const advance = () => stepTurn(nextIdx + 1, nextRound);

      if (foundUnit.side === 'HERO') {
        if (autoBattleRef.current) {
          const action = chooseAutoAction(foundUnit);
          timerRef.current = window.setTimeout(() => {
            executeHeroAction(foundUnit!.uid, action, advance);
          }, Math.round(320 / speedRef.current));
        } else {
          manualAdvanceRef.current = advance;
          setWaitingManualHeroUid(foundUnit.uid);
        }
      } else {
        timerRef.current = window.setTimeout(() => {
          executeEnemyTurn(foundUnit!.uid, advance);
        }, Math.round(320 / speedRef.current));
      }
    },
    [chooseAutoAction, executeEnemyTurn, executeHeroAction, pushLog, spawnPopup, updateTeamAp]
  );

  const startStageBattle = useCallback(
    (targetStage: StageDefinition) => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      relicTriggerRef.current = createRelicTriggerState();
      const startRelicRes = applyBattleStartRelicEffects(buildInitialUnits(targetStage));
      const fresh = startRelicRes.units;
      const order = [...fresh].sort((a, b) => getLiveUnitSpd(b, fresh) - getLiveUnitSpd(a, fresh)).map((u) => u.uid);
      unitsRef.current = fresh;
      turnOrderRef.current = order;
      setUnits(fresh);
      setTurnOrder(order);
      startRelicRes.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
      startRelicRes.logs.forEach((l) => pushLog(l));
      setActiveTurnIdx(0);
      setRoundNum(1);
      updateTeamAp(START_TEAM_AP);
      turnCursorRef.current = { idx: 0, round: 1 };
      pendingBonusTurnUidRef.current = null;
      manualAdvanceRef.current = null;
      dropBoostActiveRef.current = false;
      heroDamageRef.current = {};
      heroHealRef.current = {};
      ultAudioUsedInStageRef.current = false;
      evoltoUltShownRef.current = false;
      battleStartMsRef.current = Date.now();
      setIsPaused(false);
      isPausedRef.current = false;
      setWaitingManualHeroUid(null);
      setCutIn(null);
      setUltimateCutscene(null);
      setEvoltoCutscene(null);
      setBeamFx(null);
      setArenaAttackFx(null);
      setAttackPhaseFx([]);
      setArenaShake(false);
      setArenaFlash(null);
      if (waveAdvanceTimerRef.current) {
        window.clearTimeout(waveAdvanceTimerRef.current);
        waveAdvanceTimerRef.current = null;
      }
      setAdvancingWave(false);
      setWaveClearBanner(null);
      setResultSummary(null);
      setAutoAdvanceSec(null);
      setLogs([`เริ่ม Infinite Mode · ${targetStage.name}`]);
      setBattleState('FIGHTING');
      battleStateRef.current = 'FIGHTING';

      if (!isOverlayRef.current && fresh.some((u) => u.side === 'HERO')) {
        timerRef.current = window.setTimeout(() => {
          stepTurn(0, 1);
        }, 350);
      }
    },
    [buildInitialUnits, stepTurn, updateTeamAp]
  );

  // Sync floor when returning from outside or after save reset while no results overlay or wave transition is active
  useEffect(() => {
    const savedFloor = Math.max(1, save.infiniteFloor || 1);
    if (!resultSummary && !advancingWave && savedFloor !== playingFloor) {
      setPlayingFloor(savedFloor);
    }
  }, [advancingWave, playingFloor, resultSummary, save.infiniteFloor]);

  const startStageBattleRef = useRef(startStageBattle);
  startStageBattleRef.current = startStageBattle;

  useEffect(() => {
    startStageBattleRef.current(stage);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (waveAdvanceTimerRef.current) window.clearTimeout(waveAdvanceTimerRef.current);
      Object.values(unitAnimTimerRef.current).forEach((id) => window.clearTimeout(id));
      unitAnimTimerRef.current = {};
    };
  }, [stage, prepKey]);

  // Keep arcade BGM synced with boss vs regular stage when battle is foregrounded
  useEffect(() => {
    if (isBackgroundMode || isOverlayOpen) return;
    soundFx.setBgmScene(stage.isBossStage ? 'boss' : 'battle');
  }, [stage.isBossStage, isBackgroundMode, isOverlayOpen]);

  // Infinite Mode auto-advance on Floor Clear or auto-restart Floor 1 on Defeat
  useEffect(() => {
    if (!resultSummary || autoAdvanceSec === null || isOverlayOpen) return;
    if (autoAdvanceSec <= 0) {
      setAutoAdvanceSec(null);
      const outcome = resultSummary.outcome;
      setResultSummary(null);
      if (outcome === 'VICTORY') {
        const targetStage = buildInfiniteStage(playingFloor + 1);
        const goNext = () => {
          setAdvancingWave(false);
          setPlayingFloor((f) => f + 1);
        };
        if (onTransitionToStage) {
          setAdvancingWave(true);
          onTransitionToStage(`FLOOR ${playingFloor + 1} · ${targetStage.name}`, goNext);
        } else {
          goNext();
        }
      } else {
        const targetStage = buildInfiniteStage(1);
        const goFloorOne = () => {
          setAdvancingWave(false);
          setPlayingFloor(1);
          if (playingFloor === 1) {
            startStageBattle(targetStage);
          }
        };
        if (onTransitionToStage) {
          setAdvancingWave(true);
          onTransitionToStage(`FLOOR 1 · ${targetStage.name}`, goFloorOne);
        } else {
          goFloorOne();
        }
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setAutoAdvanceSec((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [autoAdvanceSec, isOverlayOpen, onTransitionToStage, playingFloor, resultSummary, startStageBattle]);

  // Pause cleanly when overlay panel opens, resume when closed
  const effectiveOverlayOpen = isOverlayOpen;
  useEffect(() => {
    const hasHero = unitsRef.current.some((u) => u.side === 'HERO' && u.hp > 0);
    if (
      !effectiveOverlayOpen &&
      hasHero &&
      battleStateRef.current === 'FIGHTING' &&
      !isPausedRef.current &&
      !timerRef.current &&
      !waitingManualHeroUid
    ) {
      timerRef.current = window.setTimeout(() => {
        stepTurn(turnCursorRef.current.idx, turnCursorRef.current.round);
      }, 300);
    } else if (effectiveOverlayOpen && timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [effectiveOverlayOpen, stepTurn, waitingManualHeroUid]);

  const handleTogglePause = () => {
    soundFx.tap();
    if (battleState !== 'FIGHTING') return;
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    isPausedRef.current = nextPaused;
    if (!nextPaused) {
      stepTurn(turnCursorRef.current.idx, turnCursorRef.current.round);
    } else if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // Sync Form changes made outside combat (e.g. Heroes overlay) smoothly without restarting the stage
  useEffect(() => {
    if (battleStateRef.current !== 'FIGHTING') return;
    let changed = false;
    const nextUnits = unitsRef.current.map((u) => {
      if (u.side !== 'HERO' || !u.charDef) return u;
      const prog = save.heroes[u.charDef.id];
      if (!prog) return u;
      const desiredForm: RiderFormMode = prog.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
      if ((u.formMode || 'BASE') === desiredForm) return u;
      changed = true;
      const stats = computeHeroStats(u.charDef, prog, save.inventory, save.base?.research);
      const hpRatio = u.hp > 0 ? Math.max(0.01, u.hp / Math.max(1, u.maxHp)) : 0;
      const nextHp = u.hp > 0 ? Math.min(stats.hp, Math.max(1, Math.round(stats.hp * hpRatio))) : 0;
      return {
        ...u,
        name: getDisplayRiderName(u.charDef, desiredForm),
        formMode: desiredForm,
        maxHp: stats.hp,
        hp: nextHp,
        atk: stats.atk,
        def: stats.def,
        spd: stats.spd,
        critRatePct: stats.critRatePct,
        critDmgPct: stats.critDmgPct,
      };
    });
    if (changed) {
      unitsRef.current = nextUnits;
      setUnits(nextUnits);
    }
  }, [save.heroes, save.inventory, save.base?.research]);

  const handleToggleBattleForm = (heroUid: string) => {
    const actor = unitsRef.current.find((u) => u.uid === heroUid);
    if (!actor || !actor.charDef || actor.hp <= 0) return;
    const prog = latestSaveRef.current.heroes[actor.charDef.id];
    const formDef = getRiderFormDef(actor.charDef.id);
    if (!prog?.formUnlocked || !formDef) return;

    const nextMode: RiderFormMode = actor.formMode === 'FINAL' ? 'BASE' : 'FINAL';
    const stats = computeHeroStats(
      actor.charDef,
      { ...prog, activeForm: nextMode },
      latestSaveRef.current.inventory,
      latestSaveRef.current.base?.research
    );
    const hpRatio = Math.max(0.01, actor.hp / Math.max(1, actor.maxHp));
    const nextHp = Math.min(stats.hp, Math.max(1, Math.round(stats.hp * hpRatio)));

    if (nextMode === 'FINAL') {
      soundFx.ultimate();
      triggerArenaImpact({ shake: true, flash: 'amber' });
    } else {
      soundFx.buff();
    }

    unitsRef.current = unitsRef.current.map((u) =>
      u.uid === heroUid
        ? {
            ...u,
            name: getDisplayRiderName(actor.charDef!, nextMode),
            formMode: nextMode,
            maxHp: stats.hp,
            hp: nextHp,
            atk: stats.atk,
            def: stats.def,
            spd: stats.spd,
            critRatePct: stats.critRatePct,
            critDmgPct: stats.critDmgPct,
            invincibleTurns:
              actor.charDef!.id === 'PR-020M'
                ? Math.max(u.invincibleTurns, 1)
                : u.invincibleTurns,
            anim: 'SKILL',
          }
        : u
    );
    setUnits([...unitsRef.current]);
    spawnVfx(heroUid, nextMode === 'FINAL' ? 'CRIT_BURST' : 'SHIELD');
    spawnPopup(heroUid, nextMode === 'FINAL' ? `HENSHIN! ${formDef.formName}` : 'BASE FORM', 'buff');
    pushLog(
      nextMode === 'FINAL'
        ? `✦ ${actor.charDef.name} เปลี่ยนร่างเป็น ${formDef.formName}!`
        : `${actor.charDef.name} กลับสู่ร่างปกติ`
    );
    window.setTimeout(() => {
      if (battleStateRef.current !== 'FIGHTING') return;
      unitsRef.current = unitsRef.current.map((u) =>
        u.uid === heroUid && u.hp > 0 ? { ...u, anim: 'IDLE' } : u
      );
      setUnits([...unitsRef.current]);
    }, 520);
    onToggleHeroForm?.(actor.charDef.id, nextMode);
  };

  const handleManualAction = (action: HeroActionType) => {
    if (!waitingManualHeroUid) return;
    const heroUid = waitingManualHeroUid;
    setWaitingManualHeroUid(null);
    const advance = manualAdvanceRef.current ?? (() => stepTurn(activeTurnIdx + 1, roundNum));
    manualAdvanceRef.current = null;
    executeHeroAction(heroUid, action, advance);
  };

  useEffect(() => {
    if (autoBattle && waitingManualHeroUid && battleState === 'FIGHTING' && !isPaused && !effectiveOverlayOpen) {
      const hero = unitsRef.current.find((u) => u.uid === waitingManualHeroUid);
      if (hero) {
        const action = chooseAutoAction(hero);
        setWaitingManualHeroUid(null);
        const advance = manualAdvanceRef.current ?? (() => stepTurn(activeTurnIdx + 1, roundNum));
        manualAdvanceRef.current = null;
        executeHeroAction(hero.uid, action, advance);
      }
    }
  }, [autoBattle, waitingManualHeroUid, battleState, isPaused, effectiveOverlayOpen, chooseAutoAction, executeHeroAction, stepTurn, activeTurnIdx, roundNum]);

  const heroesList = units.filter((u) => u.side === 'HERO');
  const enemiesList = units.filter((u) => u.side === 'ENEMY');
  const unlockedCount = Object.values(save.heroes).filter((h) => h.unlocked).length;
  const waitingHero = waitingManualHeroUid ? units.find((u) => u.uid === waitingManualHeroUid) : null;
  const activeUid = waitingManualHeroUid ?? turnOrder[activeTurnIdx];
  const bossFloorsLeft = playingFloor % 3 === 0 ? 0 : 3 - (playingFloor % 3);

  return (
    <>
    <div
      className={`relative z-0 w-full h-full overflow-hidden bg-[#090B10] flex flex-col justify-between select-none ${
        arenaShake ? 'animate-arena-shake' : ''
      }`}
    >
      {/* DYNAMIC PER-STAGE 16-BIT URBAN PIXEL ARENA BACKDROP */}
      <img
        key={stage.backgroundImage}
        src={stage.backgroundImage}
        alt={stage.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-bottom pixelated opacity-95 transition-opacity duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#08090E]/55 via-transparent to-[#08090E]/45" />

      {waveClearBanner && (
        <div className="pointer-events-none fixed inset-x-4 top-24 sm:top-28 z-30 flex justify-center">
          <div className="bg-[#081322]/95 border-2 border-[#4FD7E8] px-3 sm:px-5 py-1.5 shadow-[0_0_20px_rgba(79,215,232,0.45)] text-center animate-bounce">
            <div
              className="text-xs sm:text-sm font-black tracking-wider text-[#FACC15]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {waveClearBanner}
            </div>
          </div>
        </div>
      )}

      {/* IMPACT SCREEN FLASH OVERLAY */}
      {arenaFlash && (
        <div
          className={`pointer-events-none absolute inset-0 z-30 animate-arena-flash ${
            arenaFlash === 'crimson'
              ? 'bg-rose-500/30'
              : arenaFlash === 'violet'
                ? 'bg-fuchsia-500/30'
                : 'bg-amber-300/25'
          }`}
        />
      )}

      {/* SUB-HEADER ROW (Cleanly below Top Header Bar on ALL devices) */}
      <div className="battle-subheader relative z-20 flex items-start justify-between gap-1.5 sm:gap-2 pointer-events-none">
        {/* Left: Event Banner Spotlight */}
        {onOpenEvent ? (
          <button
            disabled={save.tutorialStep === 'NEED_SUMMON' || save.tutorialStep === 'NEED_TEAM'}
            onClick={() => {
              if (save.tutorialStep === 'NEED_SUMMON' || save.tutorialStep === 'NEED_TEAM') return;
              soundFx.sparkle();
              onOpenEvent();
            }}
            className={`battle-event-btn pointer-events-auto shrink-0 flex items-center gap-1 sm:gap-2 bg-gradient-to-r from-[#2A1030]/95 via-[#3B1228]/95 to-[#1F1235]/95 border border-amber-400/85 px-1 sm:px-2 py-0.5 sm:py-1 shadow-[0_0_14px_rgba(245,158,11,0.35)] transition-transform ${
              save.tutorialStep === 'NEED_SUMMON' || save.tutorialStep === 'NEED_TEAM'
                ? 'opacity-35 cursor-not-allowed'
                : 'hover:border-amber-200 cursor-pointer hover:scale-[1.02] active:scale-95'
            }`}
            title="เปิดกิจกรรมพิเศษ Kamen Rider My-th & Reiwa"
          >
            <img
              src={MYTHIC_EVENT_ASSETS.eventBanner}
              alt="My-th Event"
              className="battle-event-thumb w-7 h-5 sm:w-12 sm:h-8 lg:w-14 lg:h-9 object-cover object-top border border-amber-300/70 shrink-0"
            />
            <div className="battle-event-desktop-meta text-left leading-tight hidden sm:block">
              <div className="flex items-center gap-1">
                <span className="bg-rose-600 text-white text-[8px] font-mono font-bold px-1">
                  EVENT
                </span>
                {(save.mythicEvent?.summonTickets || 0) > 0 && (
                  <span className="bg-amber-400 text-[#090A0F] text-[8px] font-mono font-bold px-1">
                    {save.mythicEvent?.summonTickets} ตั๋ว
                  </span>
                )}
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold text-amber-200 whitespace-nowrap">
                MY-TH &amp; REIWA
              </div>
              <div className="hidden lg:block text-[9.5px] text-pink-200/90 whitespace-nowrap">
                กดเข้าร่วมอีเวนต์ →
              </div>
            </div>
            <div className="battle-event-mobile-meta sm:hidden text-left leading-tight">
              <div className="bg-rose-600 text-white text-[7.5px] font-mono font-bold px-1 inline-block">
                EVENT
              </div>
              <div className="text-[9px] font-bold text-amber-200">MY-TH</div>
            </div>
          </button>
        ) : (
          <div className="hidden md:block w-20 shrink-0" />
        )}

        {/* Center: Infinite Mode Plaque + Controls */}
        <div className="pointer-events-auto flex-1 flex flex-col items-center gap-0.5 sm:gap-1 min-w-0">
          <div className="battle-stage-plaque bg-[#111526]/92 border border-[#D9B675]/55 shadow-[0_6px_18px_rgba(0,0,0,0.65)] px-2 sm:px-4 py-0.5 sm:py-1 text-center w-full max-w-[330px] sm:max-w-[460px]">
            <div className="flex items-center justify-center gap-1.5 sm:gap-2">
              <div
                className="battle-stage-title text-[10.5px] sm:text-sm font-bold text-[#FDE68A] tracking-wider truncate inline-flex items-center gap-1"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <InfinityIcon className="w-3 h-3 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
                <span>INFINITE · FL {playingFloor} · W{roundNum}</span>
              </div>
              <div className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.5 bg-[#090C18] border border-cyan-500/40 shrink-0">
                <span className="text-[8.5px] sm:text-[9px] font-mono font-bold text-cyan-300">AP</span>
                {Array.from({ length: MAX_TEAM_AP }, (_, i) => i + 1).map((pip) => (
                  <span
                    key={pip}
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rotate-45 border ${
                      pip <= teamAp
                        ? 'bg-cyan-300 border-cyan-100 shadow-[0_0_6px_#22D3EE]'
                        : 'bg-slate-800 border-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="battle-stage-meta flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-2.5 gap-y-0 text-[8.5px] sm:text-[10px] font-mono tabular-nums text-slate-300">
              <span className="text-emerald-300">BEST {save.infiniteBestFloor || 0}</span>
              <span className="text-rose-300">
                {stage.isBossStage ? 'BOSS FLOOR' : `BOSS IN ${bossFloorsLeft}`}
              </span>
              <span className="text-amber-300">PWR {teamPower.toLocaleString()}</span>
              {(() => {
                const nextLocked = getNextLockedMode(getCommanderLevel(save));
                if (!nextLocked) return null;
                return (
                  <span className="hidden lg:inline-flex text-cyan-300 items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5 shrink-0" />
                    <span>
                      NEXT: {nextLocked.title} (LV {nextLocked.requiredLevel})
                    </span>
                  </span>
                );
              })()}
            </div>
          </div>

          <div className="flex items-center justify-center gap-1 sm:gap-1.5">
            <button
              onClick={handleTogglePause}
              className={`battle-ctrl-btn min-h-[22px] sm:min-h-[30px] min-w-[54px] sm:min-w-[74px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-bold pixel-btn inline-flex items-center justify-center gap-1 cursor-pointer ${
                isPaused ? 'bg-emerald-600 text-white' : 'bg-[#6D28D9] text-white'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isPaused ? <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> : <Pause className="w-2.5 h-2.5 sm:w-3 sm:h-3" />}
              <span>{isPaused ? 'RESUME' : 'PAUSE'}</span>
            </button>

            <button
              onClick={() => {
                soundFx.tap();
                setSpeedMult((s) => (s === 1 ? 2 : 1));
              }}
              className="battle-ctrl-btn min-h-[22px] sm:min-h-[30px] min-w-[38px] sm:min-w-[58px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-bold bg-[#0284C7] hover:bg-[#0EA5E9] text-white pixel-btn inline-flex items-center justify-center gap-1 cursor-pointer"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <FastForward className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              <span>{speedMult}x</span>
            </button>

            <button
              onClick={() => {
                soundFx.tap();
                setAutoBattle((v) => !v);
              }}
              className={`battle-ctrl-btn min-h-[22px] sm:min-h-[30px] min-w-[50px] sm:min-w-[68px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-bold pixel-btn cursor-pointer ${
                autoBattle ? 'bg-[#16A34A] text-white' : 'bg-amber-500 text-[#0B0C10]'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {autoBattle ? 'AUTO' : 'MANUAL'}
            </button>

            <button
              onClick={() => {
                soundFx.tap();
                const restartCurrent = () => startStageBattle(stage);
                if (onTransitionToStage) {
                  onTransitionToStage(`FLOOR ${playingFloor} · ${stage.name}`, restartCurrent);
                } else {
                  restartCurrent();
                }
              }}
              aria-label="Restart Wave"
              className="battle-ctrl-btn min-h-[22px] sm:min-h-[30px] min-w-[24px] sm:min-w-[32px] px-1 sm:px-2 bg-[#1E2336] text-slate-200 pixel-btn inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>

          {/* Compact Rookie Next-Step Bar (Hidden on short mobile landscape to keep arena clean) */}
          {rookieRoadmap.nextStep && dismissedHintId !== rookieRoadmap.nextStep.id && (
            <div className="battle-rookie-inline bg-[#0B1020]/90 border border-cyan-400/60 px-2.5 py-0.5 flex items-center gap-2 text-[10px] shadow-md max-w-[440px]">
              <HelpCircle className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="text-cyan-100 truncate">
                <strong className="text-amber-300">STEP {rookieRoadmap.nextStep.stepNumber}/5:</strong>{' '}
                {rookieRoadmap.nextStep.title}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  const target = rookieRoadmap.nextStep?.targetPanel;
                  if (target === 'SUMMON') onGoToSummon();
                  else if (target === 'TEAM') onGoToTeam();
                  else if (target === 'HEROES') onGoToHeroes?.();
                  else if (target === 'MODES') onGoToModes?.();
                  else if (onOpenGuide) onOpenGuide();
                }}
                className="px-1.5 py-0.2 bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/70 text-cyan-200 font-bold shrink-0 cursor-pointer whitespace-nowrap"
              >
                {rookieRoadmap.nextStep.ctaLabel}
              </button>
              {save.tutorialStep !== 'NEED_SUMMON' && save.tutorialStep !== 'NEED_TEAM' && (
                <button
                  type="button"
                  onClick={() => setDismissedHintId(rookieRoadmap.nextStep!.id)}
                  className="text-slate-400 hover:text-white px-1 cursor-pointer leading-none"
                  title="ซ่อนคำแนะนำชั่วคราว"
                  aria-label="ซ่อนคำแนะนำ"
                >
                  ×
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Combat Log + Gem Farming Card */}
        <div className="pointer-events-auto shrink-0 flex flex-col items-end gap-1.5 sm:gap-2">
          <div className="relative">
            <button
              onClick={() => {
                soundFx.tap();
                setShowStatsDrawer((v) => !v);
              }}
              className="battle-log-btn min-h-[24px] sm:min-h-[30px] px-2 sm:px-3 py-0.5 sm:py-1 bg-[#181C2E]/95 text-slate-200 text-[10px] sm:text-[11px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <BarChart3 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-300" />
              <span>LOG</span>
            </button>
            {showStatsDrawer && (
              <div className="absolute right-0 mt-1.5 w-68 sm:w-80 bg-[#121424]/95 pixel-frame p-3 z-50">
                <div className="text-xs font-bold text-amber-300 mb-1.5">Combat Log</div>
                <div className="max-h-44 overflow-y-auto space-y-1 text-[11px] font-mono">
                  {logs.map((line, i) => (
                    <div key={i} className={i === 0 ? 'text-amber-200' : 'text-slate-400'}>
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          {onOpenPatrol && patrolSummary && (() => {
            const isPatrolLocked =
              save.tutorialStep === 'NEED_SUMMON' || save.tutorialStep === 'NEED_TEAM';
            const syncPctClamped = Math.max(0, Math.min(100, Math.floor(patrolSummary.syncPct)));
            return (
              <button
                type="button"
                disabled={isPatrolLocked}
                onClick={() => {
                  if (isPatrolLocked) return;
                  onOpenPatrol();
                }}
                aria-label="เปิดระบบฟาร์มเจมและลาดตระเวน"
                title={`ฟาร์มเจม · Energy Capsule ${patrolSummary.energyCapsules}/${patrolSummary.maxEnergyCapsules} · Sync ${syncPctClamped}%`}
                className={`battle-patrol-card group w-[124px] sm:w-[162px] bg-[#0B1726]/92 border-2 px-2 py-1.5 sm:px-2.5 sm:py-2 text-left transition-all ${
                  patrolSummary.isPatrolling
                    ? 'border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                    : 'border-cyan-400/70 hover:border-amber-300 shadow-[0_4px_14px_rgba(0,0,0,0.45)]'
                } ${
                  isPatrolLocked
                    ? 'opacity-35 cursor-not-allowed'
                    : 'hover:brightness-110 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div
                    className={`relative w-7 h-7 sm:w-9 sm:h-9 shrink-0 bg-[#060C18] border flex items-center justify-center ${
                      patrolSummary.isPatrolling ? 'border-emerald-400/80' : 'border-cyan-400/45'
                    }`}
                  >
                    <img
                      src={patrolSummary.isPatrolling ? ITEM_ICON_CAPSULE : ITEM_ICON_GEM_CLUSTER}
                      alt=""
                      className={`w-5 h-5 sm:w-7 sm:h-7 object-contain ${
                        patrolSummary.isPatrolling ? 'animate-pulse' : ''
                      }`}
                    />
                    {patrolSummary.isPatrolling && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 border border-[#060C18] animate-ping" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10.5px] sm:text-xs font-bold text-[#F8F3E6] group-hover:text-amber-200 truncate">
                        ฟาร์มเจม
                      </span>
                      {patrolSummary.isPatrolling ? (
                        <span className="text-[8px] font-mono font-bold text-emerald-300 tracking-wider shrink-0">
                          LIVE
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-cyan-300/80 shrink-0">→</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[9.5px] sm:text-[10.5px] font-mono tabular-nums text-emerald-300 font-bold">
                      <img
                        src={ITEM_ICON_CAPSULE}
                        alt=""
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain shrink-0"
                      />
                      <span>
                        {patrolSummary.energyCapsules}/{patrolSummary.maxEnergyCapsules}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="battle-patrol-sync mt-1 sm:mt-1.5">
                  <div className="flex items-center justify-between text-[8.5px] sm:text-[9px] font-mono text-slate-300/90 leading-none mb-0.5">
                    <span>SYNC</span>
                    <span className={patrolSummary.isPatrolling ? 'text-emerald-300 font-bold' : 'text-cyan-200'}>
                      {syncPctClamped}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#050912] border border-black/90 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        patrolSummary.isPatrolling
                          ? 'bg-gradient-to-r from-emerald-400 to-amber-300'
                          : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                      }`}
                      style={{ width: `${syncPctClamped}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })()}
        </div>
      </div>

      {/* DRAMATIC SKILL CUT-IN BANNER (Scoped to combat width & height) */}
      {cutIn && (
        <div className="battle-cutin-wrap pointer-events-none absolute z-30 animate-cutin">
          <div
            className={`relative border-2 ${
              cutIn.isUltimate
                ? 'border-amber-300 bg-gradient-to-r from-[#7F1D1D]/92 via-[#B91C1C]/88 to-[#451A03]/92'
                : 'border-amber-200 bg-gradient-to-r from-[#2563EB]/90 via-[#3B82F6]/86 to-[#1E3A8A]/90'
            } px-2.5 sm:px-6 py-0.5 sm:py-1.5 flex items-center gap-2 sm:gap-3 shadow-2xl`}
          >
            <div className="battle-cutin-sprite -my-1 sm:-my-3 shrink-0 drop-shadow-[0_3px_0_#090A0F]">
              <PixelSprite
                character={cutIn.char}
                mode="BATTLE"
                anim={cutIn.isUltimate ? 'FINISHER' : 'SLASH'}
                size={76}
                formMode={cutIn.formMode || 'BASE'}
                customImageUrl={cutIn.customImageUrl}
              />
            </div>
            <div className="min-w-0 flex-1">
              <h2
                className="battle-cutin-title text-xs sm:text-xl font-bold text-white tracking-wide sm:tracking-wider truncate drop-shadow-[0_2px_0_#090A0F]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {cutIn.skillName}
              </h2>
              <p className="battle-cutin-sub text-[9.5px] sm:text-xs font-mono text-amber-100 truncate drop-shadow-[0_1px_0_#090A0F]">
                {cutIn.subtitle}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* CENTER COMBAT FLOOR */}
      <div
        className={`battle-floor relative z-10 min-h-0 flex-1 flex justify-between gap-2 sm:gap-6 pt-1 sm:pt-2 max-w-6xl mx-auto w-full ${
          heroesList.length === 0 ? 'items-center pb-2' : 'items-end battle-floor-active'
        }`}
      >
        {/* Arena Beam / Slash Projectile FX */}
        {beamFx && <ArenaBeamFx key={beamFx.id} direction={beamFx.direction} tone={beamFx.tone} />}
        {arenaAttackFx && (
          <ArenaAttackTravelVfx
            key={arenaAttackFx.id}
            kind={arenaAttackFx.kind}
            palette={arenaAttackFx.palette}
            direction={arenaAttackFx.direction}
          />
        )}
        {/* Left: Player 3 Riders */}
        <div
          className={
            heroesList.length === 0
              ? 'w-full flex items-center justify-center px-2'
              : 'flex flex-row items-end justify-evenly gap-1 sm:gap-4 w-[47%]'
          }
        >
          {heroesList.length === 0 ? (
            <div className="w-full max-w-sm max-h-full overflow-y-auto bg-[#121526]/95 pixel-frame-gold p-3 sm:p-5 text-center space-y-2 sm:space-y-3 shadow-2xl">
              {unlockedCount === 0 ? (
                <>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/20 border border-amber-400 text-[10px] font-mono font-bold text-amber-300">
                    TUTORIAL · STEP 1/2
                  </div>
                  <h2
                    className="text-xs sm:text-base font-bold text-[#F1EDE4]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    ยังไม่มี RIDER ในทีม!
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                    ใช้ <strong className="text-amber-300 font-mono">1,800 Gems</strong> เริ่มต้นไปสุ่มที่{' '}
                    <strong className="text-white">ตู้อธิษฐานถาวร (Standard)</strong> —{' '}
                    <strong className="text-amber-300">การันตี SSR สาย DPS 1 ตัว!</strong>
                  </p>
                  <button
                    onClick={() => {
                      soundFx.tap();
                      onGoToSummon();
                    }}
                    className="w-full min-h-[38px] sm:min-h-[46px] px-4 py-1.5 sm:py-2 bg-amber-500 hover:bg-amber-400 text-[#0B0C10] text-xs sm:text-sm font-bold pixel-btn inline-flex items-center justify-center gap-2 cursor-pointer ring-2 ring-amber-200 animate-pulse"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>ไปสุ่มตู้ STANDARD (การันตี SSR DPS)</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-500/20 border border-emerald-400 text-[10px] font-mono font-bold text-emerald-300">
                    TUTORIAL · STEP 2/2
                  </div>
                  <h2
                    className="text-xs sm:text-base font-bold text-[#F1EDE4]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    จัดทีม RIDER ({unlockedCount} ตัวพร้อมใช้)
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                    นำ Rider ที่สุ่มได้เข้าทีมให้ครบ 3 ตัว (ลองสลับตำแหน่งได้ตามใจชอบ) แล้วกด{' '}
                    <strong className="text-amber-300">ENTER COMBAT</strong> เพื่อเริ่มการต่อสู้ Infinite Floor {playingFloor}
                  </p>
                  <div className="flex flex-col gap-1.5 sm:gap-2">
                    <button
                      onClick={() => {
                        soundFx.tap();
                        onGoToTeam();
                      }}
                      className="w-full min-h-[38px] sm:min-h-[46px] px-4 py-1.5 sm:py-2 bg-emerald-500 hover:bg-emerald-400 text-[#090A0F] text-xs sm:text-sm font-bold pixel-btn inline-flex items-center justify-center gap-2 cursor-pointer ring-2 ring-emerald-200 animate-pulse"
                    >
                      <Users className="w-4 h-4" />
                      <span>ไปจัดทีมเอง (TEAM · ครบ 3 ตัว)</span>
                    </button>
                    <button
                      onClick={() => {
                        soundFx.buff();
                        onAutoAssignTeam();
                      }}
                      className="w-full min-h-[36px] sm:min-h-[40px] px-4 py-1.5 sm:py-2 bg-[#232942] hover:bg-[#2F3758] text-amber-300 text-xs font-bold pixel-btn inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Swords className="w-4 h-4" />
                      <span>จัดทีมอัตโนมัติ & เริ่มสู้ทันที</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            heroesList.map((hero) => {
              const isDead = hero.hp <= 0;
              const isActive = hero.uid === activeUid && battleState === 'FIGHTING';
              const hpPct = Math.max(0, Math.round((hero.hp / hero.maxHp) * 100));
              const unitPopups = popups.filter((p) => p.unitUid === hero.uid);
              const unitVfx = vfxList.filter((v) => v.unitUid === hero.uid);
              const visualBuffs = resolveUnitVisualBuffs(hero);
              const buffBursts = extractBuffBurstsFromPopups(unitPopups, hero.charDef);

              const motionClass =
                hero.anim === 'RUN' || hero.anim === 'DASH'
                  ? 'animate-hero-dash z-20'
                  : hero.anim === 'ATTACK'
                    ? 'animate-hero-attack z-20'
                    : hero.anim === 'SLASH'
                      ? 'animate-hero-slash z-20'
                      : hero.anim === 'SKILL'
                        ? 'animate-skill-leap z-20'
                        : hero.anim === 'FINISHER'
                          ? 'animate-hero-finisher z-30'
                          : hero.anim === 'DAMAGE'
                            ? 'animate-hit-shake'
                            : '';

              return (
                <div
                  key={hero.uid}
                  className={`relative flex flex-col items-center transition-opacity ${motionClass} ${
                    isDead ? 'opacity-25 grayscale' : ''
                  }`}
                >
                  {unitPopups.map((pop) => (
                    <div
                      key={pop.id}
                      className={`battle-popup-dmg animate-float-damage pointer-events-none absolute -top-6 left-1/2 z-30 font-mono font-bold text-sm sm:text-base whitespace-nowrap drop-shadow-[0_2px_0_#090A0F] ${
                        pop.tone === 'crit'
                          ? 'text-amber-300 text-base sm:text-lg'
                          : pop.tone === 'heal'
                            ? 'text-emerald-300'
                            : pop.tone === 'buff'
                              ? 'text-sky-300'
                              : 'text-rose-400'
                      }`}
                    >
                      {pop.text}
                    </div>
                  ))}

                  {/* VFX Burst Overlay */}
                  {unitVfx.map((v) => (
                    <div key={v.id} className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                      <PixelImpactVfx kind={v.kind} />
                    </div>
                  ))}
                  {attackPhaseFx
                    .filter((fx) => fx.unitUid === hero.uid)
                    .map((fx) => (
                      <UnitAttackPhaseVfx
                        key={fx.id}
                        kind={fx.kind}
                        palette={fx.palette}
                        mode={fx.mode}
                        flipX={fx.flipX}
                      />
                    ))}

                  {/* Overhead Mini HP & Shield Barrier Bar (High-contrast & scaled proportionally) */}
                  <div className="battle-hp-unit w-14 sm:w-24 lg:w-28 bg-[#08090E]/95 border border-black/90 p-0.5 mb-0.5 sm:mb-1 space-y-0.5 shadow-md">
                    <div className="battle-hp-bar h-1.5 sm:h-2.5 bg-[#1B2030] relative">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-200"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    {hero.shieldHp > 0 && (
                      <div className="h-0.5 sm:h-1 bg-[#0C1D33]" title={`Shield: ${hero.shieldHp}`}>
                        <div
                          className="h-full bg-sky-400 transition-all duration-200"
                          style={{
                            width: `${Math.min(100, Math.round((hero.shieldHp / Math.max(1, hero.maxShieldHp || hero.maxHp * 0.3)) * 100))}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className={`relative flex flex-col items-center ${isActive ? 'drop-shadow-[0_0_16px_rgba(251,191,36,0.9)]' : ''}`}>
                    {isActive && (
                      <div className="text-center text-[8.5px] sm:text-[9px] font-mono font-bold text-amber-300 animate-bounce leading-none mb-0.5">
                        ▼ ACT
                      </div>
                    )}
                    <UnitBuffVfxOverlay
                      activeIds={visualBuffs.activeIds}
                      auraId={visualBuffs.auraId}
                      passiveId={visualBuffs.passiveId}
                      burstEvents={buffBursts}
                      alive={!isDead}
                    >
                      <span className="battle-sprite-unit inline-flex">
                        <PixelSprite
                          character={hero.charDef}
                          mode="BATTLE"
                          anim={hero.anim}
                          size={136}
                          formMode={hero.formMode || 'BASE'}
                          customImageUrl={hero.customImageUrl}
                        />
                      </span>
                    </UnitBuffVfxOverlay>
                    <div
                      aria-hidden="true"
                      className="battle-shadow-unit pointer-events-none w-12 sm:w-20 lg:w-24 h-1.5 sm:h-2 -mt-1.5 rounded-full bg-black/60 blur-[2px]"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Enemies / Boss */}
        {heroesList.length > 0 && (
        <div className="flex flex-row items-end justify-evenly gap-1 sm:gap-5 w-[47%]">
          {enemiesList.map((enemy) => {
            const isDead = enemy.hp <= 0;
            const isActive = enemy.uid === activeUid && battleState === 'FIGHTING';
            const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
            const unitPopups = popups.filter((p) => p.unitUid === enemy.uid);
            const unitVfx = vfxList.filter((v) => v.unitUid === enemy.uid);
            const enemyVisualBuffs = resolveUnitVisualBuffs(enemy);
            const enemyBuffBursts = extractBuffBurstsFromPopups(unitPopups, enemy.charDef);

            const motionClass =
              enemy.anim === 'ATTACK' || enemy.anim === 'SKILL'
                ? 'animate-enemy-attack z-20'
                : enemy.anim === 'DAMAGE'
                  ? 'animate-hit-shake'
                  : '';

            const unitExplosions = battleExplosions.filter((e) => e.unitUid === enemy.uid);

            return (
              <div
                key={enemy.uid}
                className={`relative flex flex-col items-center transition-opacity ${motionClass}`}
              >
                {unitPopups.map((pop) => (
                  <div
                    key={pop.id}
                    className={`battle-popup-dmg animate-float-damage pointer-events-none absolute -top-6 left-1/2 z-30 font-mono font-bold text-sm sm:text-base whitespace-nowrap drop-shadow-[0_2px_0_#090A0F] ${
                      pop.tone === 'crit' ? 'text-amber-300 text-base sm:text-lg' : 'text-white'
                    }`}
                  >
                    {pop.text}
                  </div>
                ))}

                {unitVfx.map((v) => (
                  <div key={v.id} className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                    <PixelImpactVfx kind={v.kind} />
                  </div>
                ))}
                {attackPhaseFx
                  .filter((fx) => fx.unitUid === enemy.uid)
                  .map((fx) => (
                    <UnitAttackPhaseVfx
                      key={fx.id}
                      kind={fx.kind}
                      palette={fx.palette}
                      mode={fx.mode}
                      flipX={fx.flipX}
                      sizeClassName={enemy.enemyDef?.isBoss ? 'w-[195%] h-[195%]' : 'w-[185%] h-[185%]'}
                    />
                  ))}

                {unitExplosions.map((exp) => (
                  <div key={exp.id} className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none">
                    <PixelExplosionEffect
                      compact
                      hideLabel
                      isMuteki={exp.variant === 'MUTEKI'}
                      isZeztz={exp.variant === 'ZEZTZ'}
                      accentPrimary={
                        exp.accentPrimary ||
                        (exp.variant === 'ZEZTZ'
                          ? '#EF4444'
                          : exp.variant === 'MUTEKI'
                            ? '#FACC15'
                            : '#EC4899')
                      }
                      accentSecondary={
                        exp.accentSecondary ||
                        (exp.variant === 'ZEZTZ'
                          ? '#2DD4BF'
                          : exp.variant === 'MUTEKI'
                            ? '#EC4899'
                            : '#22D3EE')
                      }
                    />
                  </div>
                ))}

                <div className={`flex flex-col items-center ${isDead ? 'opacity-20 grayscale' : ''}`}>
                  <div className={`${enemy.enemyDef?.isBoss ? 'battle-hp-boss' : 'battle-hp-unit'} w-16 sm:w-28 lg:w-32 bg-[#08090E]/95 border border-black/90 p-0.5 mb-0.5 shadow-md`}>
                    <div className="battle-hp-bar h-1.5 sm:h-2.5 bg-[#2B1720] relative overflow-hidden">
                      <div
                        className="h-full bg-rose-500 transition-all duration-200"
                        style={{ width: `${hpPct}%` }}
                      />
                      {enemy.shieldHp > 0 && (
                        <div
                          className="h-full bg-sky-300/85 absolute top-0 left-0 transition-all duration-200 border-r border-white/80"
                          style={{ width: `${Math.min(100, Math.round((enemy.shieldHp / Math.max(1, enemy.maxHp)) * 100))}%` }}
                        />
                      )}
                    </div>
                    {enemy.enemyDef?.isBoss && (
                      <div className="h-[2px] sm:h-[3px] bg-[#141728] mt-[1px]">
                        <div
                          className="h-full bg-amber-400 transition-all duration-200"
                          style={{ width: `${Math.min(100, enemy.energy)}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="battle-enemy-name text-[9px] sm:text-[11px] font-mono text-rose-200 drop-shadow-[0_1px_0_#000] truncate max-w-[96px] sm:max-w-[128px]">
                    {enemy.enemyDef?.isBoss ? 'BOSS ' : ''}
                    {enemy.name}
                  </div>
                  {!isDead && (
                    <div className="flex flex-wrap items-center justify-center gap-0.5 max-w-[100px] sm:max-w-[136px] mt-0.5">
                      {enemy.shieldHp > 0 && (
                        <span className="px-1 bg-sky-900/90 border border-sky-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-sky-200 leading-tight">
                          SHD
                        </span>
                      )}
                      {enemy.atkBuffTurns > 0 && (
                        <span className="px-1 bg-amber-900/90 border border-amber-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-amber-200 leading-tight">
                          ATK+{enemy.atkBuffPercent}
                        </span>
                      )}
                      {enemy.defBuffTurns > 0 && (
                        <span className="px-1 bg-emerald-900/90 border border-emerald-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-emerald-200 leading-tight">
                          DEF+{enemy.defBuffPercent}
                        </span>
                      )}
                      {enemy.spdBuffTurns > 0 && (
                        <span className="px-1 bg-cyan-900/90 border border-cyan-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-cyan-200 leading-tight">
                          SPD+
                        </span>
                      )}
                      {enemy.reflectTurns > 0 && (
                        <span className="px-1 bg-fuchsia-900/90 border border-fuchsia-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-fuchsia-200 leading-tight">
                          RFL
                        </span>
                      )}
                      {enemy.immunityTurns > 0 && (
                        <span className="px-1 bg-yellow-900/90 border border-yellow-300/70 text-[7px] sm:text-[8px] font-mono font-bold text-yellow-100 leading-tight">
                          IMM
                        </span>
                      )}
                      {!enemy.reviveUsed && (enemy.revivePctOverride ?? 0) > 0 && (
                        <span className="px-1 bg-violet-900/90 border border-violet-300/70 text-[7px] sm:text-[8px] font-mono font-bold text-violet-100 leading-tight">
                          1UP
                        </span>
                      )}
                      {enemy.enemyPowerStacks > 0 && (
                        <span className="px-1 bg-rose-900/90 border border-rose-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-rose-100 leading-tight">
                          PWRx{enemy.enemyPowerStacks}
                        </span>
                      )}
                      {enemy.defDebuffTurns > 0 && (
                        <span className="px-1 bg-cyan-950/90 border border-cyan-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-cyan-300 leading-tight">
                          DEF-{enemy.defDebuffPercent}%
                        </span>
                      )}
                      {enemy.atkDebuffTurns > 0 && (
                        <span className="px-1 bg-rose-950/90 border border-rose-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-rose-300 leading-tight">
                          ATK-
                        </span>
                      )}
                      {enemy.spdDebuffTurns > 0 && (
                        <span className="px-1 bg-indigo-950/90 border border-indigo-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-indigo-300 leading-tight">
                          SPD-
                        </span>
                      )}
                      {enemy.burnTurns > 0 && (
                        <span className="px-1 bg-orange-950/90 border border-orange-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-orange-300 leading-tight">
                          BRN
                        </span>
                      )}
                      {enemy.poisonTurns > 0 && (
                        <span className="px-1 bg-lime-950/90 border border-lime-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-lime-300 leading-tight">
                          PSN
                        </span>
                      )}
                      {enemy.bleedTurns > 0 && (
                        <span className="px-1 bg-red-950/90 border border-red-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-red-300 leading-tight">
                          BLD
                        </span>
                      )}
                      {enemy.vulnTurns > 0 && (
                        <span className="px-1 bg-pink-950/90 border border-pink-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-pink-300 leading-tight">
                          MRK
                        </span>
                      )}
                      {enemy.silenceTurns > 0 && (
                        <span className="px-1 bg-slate-900/90 border border-slate-400/70 text-[7px] sm:text-[8px] font-mono font-bold text-slate-200 leading-tight">
                          SIL
                        </span>
                      )}
                    </div>
                  )}

                  <div className={`relative flex flex-col items-center ${isActive ? 'drop-shadow-[0_0_16px_rgba(244,63,94,0.9)]' : ''}`}>
                    {isActive && (
                      <div className="text-center text-[8.5px] sm:text-[9px] font-mono font-bold text-rose-300 animate-bounce leading-none mb-0.5">
                        ▼ ACT
                      </div>
                    )}
                    <UnitBuffVfxOverlay
                      activeIds={enemyVisualBuffs.activeIds}
                      auraId={null}
                      passiveId={null}
                      burstEvents={enemyBuffBursts}
                      alive={!isDead}
                      scaleClassName={enemy.enemyDef?.isBoss ? 'w-[148%] h-[148%]' : 'w-[154%] h-[154%]'}
                    >
                      <span className={enemy.enemyDef?.isBoss ? 'battle-sprite-boss inline-flex' : 'battle-sprite-unit inline-flex'}>
                        <PixelSprite
                          enemy={enemy.enemyDef}
                          anim={enemy.anim}
                          size={enemy.enemyDef?.isBoss ? 156 : 128}
                        />
                      </span>
                    </UnitBuffVfxOverlay>
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none h-1.5 sm:h-2 -mt-1.5 rounded-full bg-black/60 blur-[2px] ${
                        enemy.enemyDef?.isBoss
                          ? 'battle-shadow-boss w-16 sm:w-28 lg:w-32'
                          : 'battle-shadow-unit w-12 sm:w-20 lg:w-24'
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}

      {/* TACTICAL CARD HAND (Floating over top of Combat Floor when AUTO is OFF) */}
      {battleState === 'FIGHTING' && waitingHero && !autoBattle && waitingHero.charDef && (() => {
        const waitingFormDef = getRiderFormDef(waitingHero.charDef.id);
        const canHenshin = Boolean(waitingFormDef && save.heroes[waitingHero.charDef.id]?.formUnlocked);
        const isFinal = waitingHero.formMode === 'FINAL' && Boolean(waitingFormDef);
        const waitingSkills = getEffectiveSkills(waitingHero.charDef, isFinal ? 'FINAL' : 'BASE');
        const activeSkillLabel =
          isFinal && waitingFormDef ? waitingFormDef.enhancedSkillName : waitingSkills.activeSkill.name;
        const ultimateSkillLabel =
          isFinal && waitingFormDef ? waitingFormDef.enhancedUltimateName : waitingSkills.ultimateSkill.name;
        const activeApCost = getActiveSkillApCost(waitingSkills.activeSkill);
        const basicApGain = getBasicSkillApGain(waitingSkills.basicSkill);
        const isSilenced = waitingHero.silenceTurns > 0;

        return (
        <div className="battle-tactical-hand absolute top-1 inset-x-2 sm:inset-x-4 z-30 mx-auto max-w-2xl bg-[#0D1120]/95 border border-[#D9B675]/75 shadow-[0_8px_28px_rgba(0,0,0,0.9)] p-1.5 sm:p-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] sm:text-xs mb-1 pb-0.5 sm:pb-1 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 bg-[#D9B675] text-[#090B14] font-mono font-bold text-[10px]">
                TACTICAL HAND
              </span>
              <span className="font-bold text-[#FDE68A]">{waitingHero.name}</span>
              {canHenshin && (
                <button
                  onClick={() => handleToggleBattleForm(waitingHero.uid)}
                  className={`px-2 py-0.5 text-[10px] font-mono font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    isFinal
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 hover:bg-amber-500/30'
                      : 'bg-fuchsia-600/30 border-fuchsia-400 text-fuchsia-200 hover:bg-fuchsia-600/45'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{isFinal ? 'กลับร่างปกติ (0 AP)' : 'เปลี่ยนร่าง FINAL (0 AP)'}</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-3 text-[10px] sm:text-[11px] font-mono tabular-nums">
              <span className="text-cyan-300">AP {teamAp}/{MAX_TEAM_AP}</span>
              <span className="text-sky-300">Energy {waitingHero.energy}/100</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {/* Card 1: Basic (+1 AP) */}
            <button
              onClick={() => handleManualAction('BASIC')}
              className="battle-tactical-card group bg-[#161C33] hover:bg-[#1E2642] border border-slate-500/60 hover:border-cyan-400 p-2 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[68px]"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  +{basicApGain} AP
                </span>
                <Swords className="w-3.5 h-3.5 text-slate-300 group-hover:text-cyan-300" />
              </div>
              <div className="mt-0.5 sm:mt-1">
                <div className="text-[10.5px] sm:text-xs font-bold text-[#F3EFE6] truncate">
                  {waitingSkills.basicSkill.name}
                </div>
                <div className="text-[9px] sm:text-[10px] font-mono text-slate-400 truncate">
                  +{waitingSkills.basicSkill.energyGain ?? 25} Energy · Basic
                </div>
              </div>
            </button>

            {/* Card 2: Active Skill (1–2 AP) */}
            <button
              disabled={waitingHero.skillCooldown > 0 || teamAp < activeApCost || isSilenced}
              onClick={() => handleManualAction('ACTIVE')}
              className="battle-tactical-card group bg-[#142038] hover:bg-[#1A2D4F] disabled:opacity-40 border border-sky-500/60 hover:border-sky-300 p-2 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[68px]"
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[9px] font-mono font-bold px-1.5 py-0.5 border ${
                    activeApCost >= 2
                      ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                      : 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                  }`}
                >
                  {activeApCost} AP
                </span>
                <Shield className="w-3.5 h-3.5 text-sky-300" />
              </div>
              <div className="mt-0.5 sm:mt-1">
                <div className="text-[10.5px] sm:text-xs font-bold text-white truncate">
                  {isSilenced
                    ? 'Silenced'
                    : waitingHero.skillCooldown > 0
                      ? `CD ${waitingHero.skillCooldown}T`
                      : teamAp < activeApCost
                        ? 'Low AP'
                        : activeSkillLabel}
                </div>
                <div className="text-[9px] sm:text-[10px] font-mono text-sky-200/80 truncate">
                  +{waitingSkills.activeSkill.energyGain ?? 35} Energy · Skill
                </div>
              </div>
            </button>

            {/* Card 3: Guard (+1 AP, Shield +14%, DEF +25%) */}
            <button
              onClick={() => handleManualAction('GUARD')}
              className="battle-tactical-card group bg-[#12202A] hover:bg-[#192F3E] border border-emerald-500/70 hover:border-emerald-300 p-2 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[68px]"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-emerald-500/25 text-emerald-200 border border-emerald-400/50">
                  +1 AP
                </span>
                <Shield className="w-3.5 h-3.5 text-emerald-300" />
              </div>
              <div className="mt-0.5 sm:mt-1">
                <div className="text-[10.5px] sm:text-xs font-bold text-emerald-100 truncate">
                  Guard
                </div>
                <div className="text-[9px] sm:text-[10px] font-mono text-emerald-300 truncate">Shield +14% · DEF+25%</div>
              </div>
            </button>

            {/* Card 4: Ego Ultimate (0 AP, 100 Energy) */}
            <button
              disabled={waitingHero.energy < 100 || isSilenced}
              onClick={() => handleManualAction('ULTIMATE')}
              className="battle-tactical-card group bg-[#2A1C12] hover:bg-[#3B2614] disabled:opacity-40 border border-[#D9B675] p-2 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[68px]"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-amber-400 text-[#0B0D18]">
                  {(waitingSkills.ultimateSkill.apDelta ?? 0) > 0
                    ? `+${waitingSkills.ultimateSkill.apDelta} AP · EGO`
                    : '0 AP · EGO'}
                </span>
                <Zap className="w-3.5 h-3.5 text-amber-300" />
              </div>
              <div className="mt-0.5 sm:mt-1">
                <div className="text-[10.5px] sm:text-xs font-bold text-[#FDE68A] truncate">
                  {ultimateSkillLabel}
                </div>
                <div className="text-[9px] sm:text-[10px] font-mono text-amber-200/80 truncate">
                  {waitingHero.energy >= 100 ? 'READY BURST!' : `Energy ${waitingHero.energy}/100`}
                </div>
              </div>
            </button>
          </div>
        </div>
        );
      })()}
      </div>

      {/* BOTTOM PARTY DECK + MORE MENU BUTTON */}
      <div className="battle-party-footer relative z-20 flex items-stretch gap-1.5 sm:gap-2">
        <div className="battle-party-grid flex-1 min-w-0 grid grid-cols-3 gap-1.5 sm:gap-2 no-scrollbar">
          {heroesList.map((hero) => {
            const hpPct = Math.max(0, Math.round((hero.hp / hero.maxHp) * 100));
            const prog = hero.charDef ? save.heroes[hero.charDef.id] : null;
            const isTurn = hero.uid === activeUid && battleState === 'FIGHTING';
            const teamAuraIds = computeTeamAuraSummary(
              heroesList.filter((h) => h.hp > 0)
            ).auraIds;
            const heroBuffs = buildUnitActiveBuffBadges({
              charDef: hero.charDef,
              formMode: hero.formMode,
              atkBuffPct: hero.atkBuffPercent,
              atkBuffTurns: hero.atkBuffTurns,
              defBuffPct: hero.defBuffPercent,
              defBuffTurns: hero.defBuffTurns,
              spdBuffPct: hero.spdBuffPct,
              spdBuffTurns: hero.spdBuffTurns,
              critBuffPct: hero.critBuffPct,
              critBuffTurns: hero.critBuffTurns,
              shieldHp: hero.shieldHp,
              regenPct: hero.regenPct,
              regenTurns: hero.regenTurns,
              energyRegenAmt: hero.energyRegenAmt,
              energyRegenTurns: hero.energyRegenTurns,
              immunityTurns: hero.immunityTurns,
              invincibleTurns: hero.invincibleTurns,
              reviveUsed: hero.reviveUsed,
              teamAuraIds,
              dmgCutPct: hero.dmgCutPct,
              dmgCutTurns: hero.dmgCutTurns,
              reflectPct: hero.reflectPct,
              reflectTurns: hero.reflectTurns,
              tauntTurns: hero.tauntTurns,
              counterTurns: hero.counterTurns,
              gaugeGuard: hero.gaugeGuard,
              extraLife: hero.extraLife,
              stackCount: hero.stackCount,
            });

            return (
              <div
                key={hero.uid}
                role="button"
                tabIndex={0}
                onClick={() => {
                  soundFx.tap();
                  setInspectBuffTarget({ uid: hero.uid });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    soundFx.tap();
                    setInspectBuffTarget({ uid: hero.uid });
                  }
                }}
                title="กดเพื่อดูรายละเอียดบัฟและสถานะของตัวละคร"
                className={`battle-party-card bg-[#111526]/95 border cursor-pointer transition-colors hover:border-cyan-400/75 ${
                  isTurn
                    ? 'border-[#FDE68A] shadow-[0_0_10px_rgba(253,230,138,0.4)]'
                    : 'border-[#2E3859]'
                } p-1.5 sm:p-2 flex items-center gap-1.5 sm:gap-2`}
              >
                <div className="hidden lg:flex shrink-0 w-12 h-14 bg-[#090C16] border border-white/10 items-center justify-center overflow-hidden">
                  <PixelSprite
                    character={hero.charDef}
                    mode="FULL_BODY"
                    anim={hero.anim}
                    size={52}
                    formMode={hero.formMode || 'BASE'}
                    customImageUrl={prog?.customFullBodyImage}
                  />
                </div>

                <div className="battle-party-card-inner min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                  <div className="battle-party-card-header flex items-center justify-between gap-1 text-[9.5px] sm:text-[11px]">
                    <span className="font-bold text-[#F1EDE4] truncate uppercase inline-flex items-center gap-1 min-w-0">
                      {hero.charDef && <RoleIcon role={hero.charDef.role} size={13} glow={false} />}
                      <span className="truncate">{hero.name}</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {hero.invincibleTurns > 0 && (
                        <span className="px-1 bg-amber-400 text-[#090A0F] text-[8px] sm:text-[9px] font-mono font-black">
                          MUTEKI
                        </span>
                      )}
                      <span className="font-mono text-[#D9B675]">LV{prog?.level || 1}</span>
                    </div>
                  </div>
                  <div className="hidden lg:flex items-center justify-between text-[9px] font-mono text-slate-300">
                    <span>
                      <span className="inline-flex items-center gap-1">
                        {hero.charDef?.element && <ElementIcon element={hero.charDef.element} size={13} />}
                        {hero.charDef?.role} · {hero.charDef?.rarity} · {hero.charDef?.element}
                      </span>
                    </span>
                    <span className={hero.energy >= 100 ? 'text-amber-300 font-bold' : 'text-sky-300'}>
                      EN {hero.energy}/100
                    </span>
                  </div>
                  <div className="battle-party-card-hp relative h-2.5 sm:h-3.5 bg-[#080A12] border border-white/15 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-200"
                      style={{ width: `${hpPct}%` }}
                    />
                    {hero.shieldHp > 0 && (
                      <div
                        className="absolute inset-y-0 left-0 bg-sky-400/55 border-r border-sky-200 pointer-events-none transition-all duration-200"
                        style={{
                          width: `${Math.min(100, Math.round((hero.shieldHp / Math.max(1, hero.maxHp)) * 100))}%`,
                        }}
                      />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] sm:text-[9.5px] font-mono tabular-nums font-bold text-white drop-shadow-[0_1px_1px_#000]">
                      {hero.hp} / {hero.maxHp}
                      {hero.shieldHp > 0 ? ` (+${hero.shieldHp})` : ''}
                    </span>
                  </div>
                  {/* Energy Gauge */}
                  <div className="battle-party-card-mini h-1 sm:h-1.5 bg-[#080A12] border border-white/10 overflow-hidden" title="Ultimate Energy">
                    <div
                      className={`h-full transition-all duration-200 ${
                        hero.energy >= 100 ? 'bg-amber-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${hero.energy}%` }}
                    />
                  </div>
                  {/* HSR-Style Compact Buff Icon Row */}
                  <div>
                    <BattleBuffStrip
                      buffs={heroBuffs}
                      maxVisible={5}
                      onInspect={(buffId) => {
                        soundFx.tap();
                        setInspectBuffTarget({ uid: hero.uid, focusBuffId: buffId });
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          disabled={save.tutorialStep === 'NEED_SUMMON' || save.tutorialStep === 'NEED_TEAM'}
          onClick={() => {
            if (save.tutorialStep === 'NEED_SUMMON' || save.tutorialStep === 'NEED_TEAM') return;
            soundFx.tap();
            onOpenMore();
          }}
          className={`battle-more-btn relative w-11 sm:w-20 lg:w-24 bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white pixel-btn px-1 sm:px-2 py-0.5 sm:py-1 flex flex-col items-center justify-center gap-0.5 shrink-0 ${
            save.tutorialStep === 'NEED_SUMMON' || save.tutorialStep === 'NEED_TEAM'
              ? 'opacity-35 cursor-not-allowed'
              : 'hover:from-[#60A5FA] hover:to-[#2563EB] cursor-pointer'
          }`}
        >
          <span className="battle-more-event-tag hidden md:inline-block absolute -top-2 -right-1 px-1 py-0.2 bg-gradient-to-r from-amber-500 to-rose-600 border border-amber-300 text-[8.5px] font-bold text-white rounded shadow-sm">
            EVENT
          </span>
          <span className="hidden lg:inline-block text-[8.5px] font-mono font-bold bg-[#0B0C10]/85 text-sky-200 px-1.5 py-0.5 leading-none">
            MENU
          </span>
          <MoreHorizontal className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-white" />
          <span
            className="battle-more-label text-[8.5px] sm:text-xs font-bold tracking-wide"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            MORE
          </span>
        </button>
      </div>
      </div>

      {/* LEVEL COMPLETE / INFINITE RUN RESULTS SCREEN */}
      {resultSummary && (
        <StageResultsScreen
          summary={resultSummary}
          nextStage={nextStage}
          teamPower={teamPower}
          autoNextEnabled={autoNextEnabled}
          autoAdvanceSec={autoAdvanceSec}
          onNextStage={() => {
            soundFx.tap();
            setAutoAdvanceSec(null);
            setResultSummary(null);
            const goNext = () => {
              setAdvancingWave(false);
              setPlayingFloor((f) => f + 1);
            };
            if (onTransitionToStage) {
              setAdvancingWave(true);
              onTransitionToStage(`FLOOR ${playingFloor + 1} · ${nextStage.name}`, goNext);
            } else {
              goNext();
            }
          }}
          onRestartFloorOne={() => {
            soundFx.tap();
            setAutoAdvanceSec(null);
            setResultSummary(null);
            const floorOneStage = buildInfiniteStage(1);
            const goFloorOne = () => {
              setAdvancingWave(false);
              setPlayingFloor(1);
              if (playingFloor === 1) {
                startStageBattle(floorOneStage);
              }
            };
            if (onTransitionToStage) {
              setAdvancingWave(true);
              onTransitionToStage(`FLOOR 1 · ${floorOneStage.name}`, goFloorOne);
            } else {
              goFloorOne();
            }
          }}
          onGoToTeam={() => {
            soundFx.tap();
            setAutoAdvanceSec(null);
            onGoToTeam();
          }}
          onGoToHeroes={
            onGoToHeroes
              ? () => {
                  soundFx.tap();
                  setAutoAdvanceSec(null);
                  onGoToHeroes();
                }
              : undefined
          }
          onToggleAutoNext={() => {
            soundFx.tap();
            setAutoNextEnabled((prev) => {
              const next = !prev;
              if (!next) {
                setAutoAdvanceSec(null);
              } else {
                setAutoAdvanceSec(resultSummary.outcome === 'VICTORY' ? 3 : 5);
              }
              return next;
            });
          }}
          onCancelAutoAdvance={() => {
            soundFx.tap();
            setAutoAdvanceSec(null);
          }}
        />
      )}
      {ultimateCutscene && (
        <UltimateCutscene
          character={ultimateCutscene.charDef}
          formMode={ultimateCutscene.formMode}
          customImageUrl={ultimateCutscene.customImageUrl}
          skillName={ultimateCutscene.skillName}
          speedMultiplier={speedMult}
          targetEnemies={ultimateCutscene.targetEnemies}
          allowAudio={ultimateCutscene.allowAudio}
          onComplete={ultimateCutscene.onDone}
        />
      )}
      {evoltoCutscene && (
        <EvoltoUltimateCutscene
          bossName={evoltoCutscene.bossName}
          skillName={evoltoCutscene.skillName}
          enemyDef={evoltoCutscene.enemyDef}
          targetHeroes={evoltoCutscene.targetHeroes}
          speedMultiplier={speedMult}
          allowAudio
          onComplete={evoltoCutscene.onDone}
        />
      )}
      {inspectBuffTarget && (() => {
        const inspectedUnit = heroesList.find((h) => h.uid === inspectBuffTarget.uid);
        if (!inspectedUnit) return null;
        const prog = inspectedUnit.charDef ? save.heroes[inspectedUnit.charDef.id] : null;
        const teamAuraIds = computeTeamAuraSummary(heroesList.filter((h) => h.hp > 0)).auraIds;
        const modalTarget: HeroBuffInspectorTarget = {
          name: inspectedUnit.name,
          role: inspectedUnit.charDef?.role,
          element: inspectedUnit.charDef?.element,
          level: prog?.level,
          hp: inspectedUnit.hp,
          maxHp: inspectedUnit.maxHp,
          shieldHp: inspectedUnit.shieldHp,
          energy: inspectedUnit.energy,
          atk: inspectedUnit.atk,
          def: inspectedUnit.def,
          spd: inspectedUnit.spd,
          defDebuffPercent: inspectedUnit.defDebuffPercent,
          defDebuffTurns: inspectedUnit.defDebuffTurns,
          focusBuffId: inspectBuffTarget.focusBuffId,
          buffs: buildUnitActiveBuffBadges({
            charDef: inspectedUnit.charDef,
            formMode: inspectedUnit.formMode,
            atkBuffPct: inspectedUnit.atkBuffPercent,
            atkBuffTurns: inspectedUnit.atkBuffTurns,
            defBuffPct: inspectedUnit.defBuffPercent,
            defBuffTurns: inspectedUnit.defBuffTurns,
            spdBuffPct: inspectedUnit.spdBuffPct,
            spdBuffTurns: inspectedUnit.spdBuffTurns,
            critBuffPct: inspectedUnit.critBuffPct,
            critBuffTurns: inspectedUnit.critBuffTurns,
            shieldHp: inspectedUnit.shieldHp,
            regenPct: inspectedUnit.regenPct,
            regenTurns: inspectedUnit.regenTurns,
            energyRegenAmt: inspectedUnit.energyRegenAmt,
            energyRegenTurns: inspectedUnit.energyRegenTurns,
            immunityTurns: inspectedUnit.immunityTurns,
            invincibleTurns: inspectedUnit.invincibleTurns,
            reviveUsed: inspectedUnit.reviveUsed,
            teamAuraIds,
            dmgCutPct: inspectedUnit.dmgCutPct,
            dmgCutTurns: inspectedUnit.dmgCutTurns,
            reflectPct: inspectedUnit.reflectPct,
            reflectTurns: inspectedUnit.reflectTurns,
            tauntTurns: inspectedUnit.tauntTurns,
            counterTurns: inspectedUnit.counterTurns,
            gaugeGuard: inspectedUnit.gaugeGuard,
            extraLife: inspectedUnit.extraLife,
            stackCount: inspectedUnit.stackCount,
          }),
        };
        return (
          <HeroBuffDetailModal
            key={`${inspectedUnit.uid}-${inspectBuffTarget.focusBuffId || 'all'}`}
            target={modalTarget}
            onClose={() => setInspectBuffTarget(null)}
          />
        );
      })()}
    </>
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crown, FastForward, Pause, Play, Shield, Skull, Sparkles, Star, Swords, Trophy, X, Zap } from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { getDisplayRiderName, getEffectiveSkills, getRiderFormDef } from '../data/riderForms';
import {
  AnimState,
  CharacterDefinition,
  DimensionBlessing,
  ElementType,
  EnemyDefinition,
  PlayerSaveState,
  RelicSetId,
  RiderFormMode,
} from '../types/game';
import { computeHeroStats } from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';
import { ArenaBeamFx, ArenaBeamFxProps, PixelImpactVfx, PixelSprite, VfxKind } from './PixelSprite';
import { resolveOooAttackAnim, resolveOooOnHitVfxKind } from './OooImpactVfx';
import { isEvoltoBlackHoleBoss } from '../data/evoltoAnimSprites';
import { hasCinematicUltimate, UltimateCutscene } from './UltimateCutscene';
import { EvoltoUltimateCutscene, EvoltoUltimateTargetHero } from './EvoltoUltimateCutscene';
import { PixelExplosionEffect, UltimateTargetEnemy } from './CutsceneEffects';
import { BattleBuffStrip, HeroBuffDetailModal, HeroBuffInspectorTarget } from './BuffIcon';
import { RoleIcon } from './RoleBadge';
import { computeFinalElementalDamage, getElementalMatchup } from '../utils/elementSystem';
import { UnitBuffVfxOverlay } from './PixelBuffVfx';
import { ArenaAttackTravelVfx, UnitAttackPhaseVfx } from './PixelAttackVfx';
import { BuffIconId, resolveRiderBuffProfile } from '../data/buffSystem';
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
  computeTeamAuraSummary,
  getActiveSkillApCost,
  getBasicSkillApGain,
  getEffectiveUnitSpd,
  INITIAL_BUFF_TRACKERS,
  MAX_TEAM_AP,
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

export interface RivalRiderEnemy {
  uid: string;
  charDef: CharacterDefinition;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  formMode?: RiderFormMode;
}

export interface ModeBattleConfig {
  modeTitle: string;
  stageTitle: string;
  subtitle?: string;
  backgroundImage: string;
  enemies?: EnemyDefinition[];
  rivalRiders?: RivalRiderEnemy[];
  blessings?: DimensionBlessing[];
  initialHpRatio?: number;
  startEnergyBonus?: number;
  heroAtkModPct?: number;
  heroDefModPct?: number;
  maxWaves?: number; // max rounds for Raid (e.g. 12)
  isRaid?: boolean;
  onFinish: (result: {
    outcome: 'VICTORY' | 'DEFEAT';
    damageDealt: number;
    remainingHpRatio: number;
    turnsUsed: number;
  }) => void;
  onCancel: () => void;
}

interface CombatUnit extends UnitBuffTrackers {
  uid: string;
  side: 'HERO' | 'ENEMY';
  name: string;
  charDef?: CharacterDefinition;
  enemyDef?: EnemyDefinition;
  formMode?: RiderFormMode;
  isRivalRider?: boolean;
  customImageUrl?: string;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRatePct?: number;
  critDmgPct?: number;
  energy: number;
  skillCooldown: number;
  defBuffPct: number;
  defBuffTurns: number;
  defDebuffPct: number;
  defDebuffTurns: number;
  atkBuffPct: number;
  atkBuffTurns: number;
  invincibleTurns: number;
  anim: AnimState;
  relicBonuses?: ReturnType<typeof computeHeroStats>['relicBonuses'];
  relic4PcSets?: RelicSetId[];
}

const MODE_UNIT_ADAPTER: CombatStatAdapter<CombatUnit> = {
  getAtkBuffPct: (u) => u.atkBuffPct,
  setAtkBuff: (u, pct, turns) => ({ ...u, atkBuffPct: pct, atkBuffTurns: turns }),
  getDefBuffPct: (u) => u.defBuffPct,
  setDefBuff: (u, pct, turns) => ({ ...u, defBuffPct: pct, defBuffTurns: turns }),
  getDefDebuffPct: (u) => u.defDebuffPct,
  setDefDebuff: (u, pct, turns) => ({ ...u, defDebuffPct: pct, defDebuffTurns: turns }),
};

interface PopupMsg {
  id: string;
  uid: string;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'buff';
}

interface VfxMsg {
  id: string;
  uid: string;
  kind: VfxKind;
}

interface ActiveBeam {
  id: string;
  direction: 'HERO_TO_ENEMY' | 'ENEMY_TO_HERO';
  tone: ArenaBeamFxProps['tone'];
}

function getElementVfxKind(element?: ElementType, isCrit = false): VfxKind {
  if (isCrit) return 'CRIT_BURST';
  if (element === 'Fire') return 'FLAME';
  if (element === 'Shadow') return 'VOID';
  if (element === 'Lightning' || element === 'Water' || element === 'Wind') return 'LIGHTNING';
  return 'SLASH';
}

function getElementBeamTone(element?: ElementType): ArenaBeamFxProps['tone'] {
  if (element === 'Fire') return 'crimson';
  if (element === 'Shadow' || element === 'Psychic') return 'violet';
  if (element === 'Lightning' || element === 'Water' || element === 'Wind') return 'cyan';
  return 'amber';
}

function getModeElementalAdvantage(attacker?: ElementType, defender?: ElementType) {
  return getElementalMatchup(attacker, defender);
}

type ActionKind = 'BASIC' | 'ACTIVE' | 'ULTIMATE' | 'GUARD';

export const ModeBattleModal: React.FC<{
  save: PlayerSaveState;
  config: ModeBattleConfig;
}> = ({ save, config }) => {
  const [autoBattle, setAutoBattle] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [teamAp, setTeamAp] = useState(START_TEAM_AP);
  const [roundNum, setRoundNum] = useState(1);
  const [damageDealt, setDamageDealt] = useState(0);
  const [outcome, setOutcome] = useState<'FIGHTING' | 'VICTORY' | 'DEFEAT'>('FIGHTING');
  const [waitingHeroUid, setWaitingHeroUid] = useState<string | null>(null);
  const [activeUid, setActiveUid] = useState<string | null>(null);
  const [popups, setPopups] = useState<PopupMsg[]>([]);
  const [vfxList, setVfxList] = useState<VfxMsg[]>([]);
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
  const [battleExplosions, setBattleExplosions] = useState<
    {
      id: string;
      uid: string;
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
  const [logs, setLogs] = useState<string[]>([`▶ เริ่มการต่อสู้: ${config.stageTitle}`]);
  const [inspectBuffTarget, setInspectBuffTarget] = useState<{ uid: string; focusBuffId?: BuffIconId } | null>(null);

  const blessingTotals = useMemo(() => {
    const list = config.blessings || [];
    return {
      atkPct: list.reduce((s, b) => s + (b.atkPct || 0), 0),
      hpPct: list.reduce((s, b) => s + (b.hpPct || 0), 0),
      defPct: list.reduce((s, b) => s + (b.defPct || 0), 0),
      spdPct: list.reduce((s, b) => s + (b.spdPct || 0), 0),
      critPct: list.reduce((s, b) => s + (b.critPct || 0), 0),
      lifestealPct: list.reduce((s, b) => s + (b.lifestealPct || 0), 0),
      startEnergy: list.reduce((s, b) => s + (b.startEnergy || 0), 0),
    };
  }, [config.blessings]);

  const unitsRef = useRef<CombatUnit[]>([]);
  const [units, setUnits] = useState<CombatUnit[]>([]);
  const orderRef = useRef<string[]>([]);
  const cursorRef = useRef(0);
  const roundRef = useRef(1);
  const apRef = useRef(START_TEAM_AP);
  const damageRef = useRef(0);
  const outcomeRef = useRef<'FIGHTING' | 'VICTORY' | 'DEFEAT'>('FIGHTING');
  const autoRef = useRef(autoBattle);
  const pausedRef = useRef(isPaused);
  const speedRef = useRef(speedMult);
  const timerRef = useRef<number | null>(null);
  const pendingBonusTurnUidRef = useRef<string | null>(null);
  const manualAdvanceRef = useRef<(() => void) | null>(null);
  const heroDmgRef = useRef<Record<string, number>>({});
  const ultAudioUsedInStageRef = useRef(false);
  const oooHitCountRef = useRef<Record<string, number>>({});
  const relicTriggerRef = useRef(createRelicTriggerState());

  autoRef.current = autoBattle;
  pausedRef.current = isPaused;
  speedRef.current = speedMult;

  const pushLog = useCallback((msg: string) => {
    setLogs((prev) => [msg, ...prev].slice(0, 24));
  }, []);

  const spawnPopup = useCallback((uid: string, text: string, tone: PopupMsg['tone']) => {
    const id = `mp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPopups((prev) => [...prev, { id, uid, text, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 850);
  }, []);

  const spawnVfx = useCallback((uid: string, kind: VfxMsg['kind']) => {
    const id = `mv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setVfxList((prev) => [...prev, { id, uid, kind }]);
    window.setTimeout(() => {
      setVfxList((prev) => prev.filter((v) => v.id !== id));
    }, 560);
  }, []);

  const spawnBattleExplosion = useCallback(
    (
      uid: string,
      variant: 'BASE' | 'MUTEKI' | 'ZEZTZ',
      accentPrimary?: string,
      accentSecondary?: string
    ) => {
      const id = `mexp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setBattleExplosions((prev) => [...prev, { id, uid, variant, accentPrimary, accentSecondary }]);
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
      const id = `matk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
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
      const id = `maatk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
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
        const id = `mbeam-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        setBeamFx({ id, ...opts.beam });
        window.setTimeout(() => {
          setBeamFx((prev) => (prev?.id === id ? null : prev));
        }, 400);
      }
    },
    []
  );

  const buildInitialUnits = useCallback((): CombatUnit[] => {
    const heroes: CombatUnit[] = [];
    const hpRatio = Math.max(0.2, Math.min(1, config.initialHpRatio ?? 1));
    const atkMult = 1 + ((blessingTotals.atkPct + (config.heroAtkModPct || 0)) / 100);
    const hpMult = 1 + blessingTotals.hpPct / 100;
    const defMult = 1 + ((blessingTotals.defPct + (config.heroDefModPct || 0)) / 100);
    const spdMult = 1 + blessingTotals.spdPct / 100;
    const initEnergy = Math.min(100, 40 + blessingTotals.startEnergy + (config.startEnergyBonus || 0));

    save.teamIds.forEach((charId, idx) => {
      if (!charId) return;
      const char = CHARACTER_MAP[charId];
      const prog = save.heroes[charId];
      if (!char || !prog || !prog.unlocked) return;
      const formMode: RiderFormMode = prog.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
      const isMuteki = char.id === 'PR-020M';
      const st = computeHeroStats(char, prog, save.inventory, save.base?.research);
      const profile = resolveRiderBuffProfile(char, formMode);
      const ironDefMult = profile.passive === 'IRON_BODY' ? 1.1 : 1;
      const masteryCritAdd = profile.passive === 'TACTICAL_MASTERY' ? 10 : 0;
      const maxHp = Math.max(100, Math.round(st.hp * hpMult));
      heroes.push({
        uid: `m-hero-${char.id}-${idx}`,
        side: 'HERO',
        name: getDisplayRiderName(char, formMode),
        charDef: char,
        formMode,
        customImageUrl: prog.customBattleImage,
        maxHp,
        hp: Math.max(1, Math.round(maxHp * hpRatio)),
        atk: Math.max(30, Math.round(st.atk * atkMult)),
        def: Math.max(10, Math.round(st.def * defMult * ironDefMult)),
        spd: Math.max(40, Math.round(st.spd * spdMult)),
        critRatePct: (st.critRatePct ?? 16) + masteryCritAdd,
        critDmgPct: st.critDmgPct,
        energy: Math.min(
          100,
          (isMuteki ? Math.max(initEnergy, 50) : initEnergy) + (st.startEnergyBonus || 0)
        ),
        skillCooldown: 0,
        defBuffPct: 0,
        defBuffTurns: 0,
        defDebuffPct: 0,
        defDebuffTurns: 0,
        atkBuffPct: 0,
        atkBuffTurns: 0,
        invincibleTurns: isMuteki ? 1 : 0,
        ...INITIAL_BUFF_TRACKERS,
        anim: 'IDLE',
        relicBonuses: st.relicBonuses,
        relic4PcSets: st.activeFourPieceSetIds,
      });
    });

    const enemies: CombatUnit[] = [];
    if (config.rivalRiders && config.rivalRiders.length > 0) {
      config.rivalRiders.forEach((rv) => {
        enemies.push({
          uid: rv.uid,
          side: 'ENEMY',
          name: rv.formMode === 'FINAL' ? getDisplayRiderName(rv.charDef, 'FINAL') : rv.charDef.name,
          charDef: rv.charDef,
          formMode: rv.formMode || 'BASE',
          isRivalRider: true,
          maxHp: rv.hp,
          hp: rv.hp,
          atk: rv.atk,
          def: rv.def,
          spd: rv.spd,
          energy: 35,
          skillCooldown: 0,
          defBuffPct: 0,
          defBuffTurns: 0,
          defDebuffPct: 0,
          defDebuffTurns: 0,
          atkBuffPct: 0,
          atkBuffTurns: 0,
          invincibleTurns: 0,
          ...INITIAL_BUFF_TRACKERS,
          anim: 'IDLE',
        });
      });
    } else if (config.enemies) {
      config.enemies.forEach((en, idx) => {
        enemies.push({
          uid: `m-enemy-${en.id}-${idx}`,
          side: 'ENEMY',
          name: en.name,
          enemyDef: en,
          maxHp: en.hp,
          hp: en.hp,
          atk: en.atk,
          def: en.def,
          spd: en.spd,
          energy: 0,
          skillCooldown: 0,
          defBuffPct: 0,
          defBuffTurns: 0,
          defDebuffPct: 0,
          defDebuffTurns: 0,
          atkBuffPct: 0,
          atkBuffTurns: 0,
          invincibleTurns: 0,
          ...INITIAL_BUFF_TRACKERS,
          anim: 'IDLE',
        });
      });
    }

    return [...heroes, ...enemies];
  }, [save, config, blessingTotals]);

  const finishBattle = useCallback((res: 'VICTORY' | 'DEFEAT') => {
    outcomeRef.current = res;
    setOutcome(res);
    pendingBonusTurnUidRef.current = null;
    manualAdvanceRef.current = null;
    setActiveUid(null);
    setWaitingHeroUid(null);
    setUltimateCutscene(null);
    setEvoltoCutscene(null);
    setArenaAttackFx(null);
    setAttackPhaseFx([]);
    if (res === 'VICTORY') {
      soundFx.victory();
      unitsRef.current = unitsRef.current.map((u) => (u.side === 'HERO' && u.hp > 0 ? { ...u, anim: 'VICTORY' } : u));
      setUnits(unitsRef.current);
    }
  }, []);

  const stepTurnRef = useRef<(idx: number, rnd: number) => void>(() => {});

  const unitAnimTimerRef = useRef<Record<string, number>>({});

  const setUnitAnim = useCallback((uid: string, anim: AnimState, durationMs = 520) => {
    if (unitAnimTimerRef.current[uid]) {
      window.clearTimeout(unitAnimTimerRef.current[uid]);
      delete unitAnimTimerRef.current[uid];
    }
    unitsRef.current = unitsRef.current.map((u) => (u.uid === uid ? { ...u, anim } : u));
    setUnits([...unitsRef.current]);
    if (anim !== 'VICTORY' && anim !== 'IDLE') {
      unitAnimTimerRef.current[uid] = window.setTimeout(() => {
        delete unitAnimTimerRef.current[uid];
        if (outcomeRef.current !== 'FIGHTING') return;
        unitsRef.current = unitsRef.current.map((u) => (u.uid === uid && u.hp > 0 ? { ...u, anim: 'IDLE' } : u));
        setUnits([...unitsRef.current]);
      }, durationMs);
    }
  }, []);

  const executeHeroAction = useCallback(
    (heroUid: string, action: ActionKind, next: () => void) => {
      const all = unitsRef.current;
      const idx = all.findIndex((u) => u.uid === heroUid);
      if (idx === -1 || all[idx].hp <= 0 || !all[idx].charDef) {
        next();
        return;
      }
      let actor = { ...all[idx] };
      const char = actor.charDef!;
      const prog = save.heroes[char.id];
      const effSkills = getEffectiveSkills(char, actor.formMode || 'BASE');
      const activeApCost = getActiveSkillApCost(effSkills.activeSkill);
      const isSilenced = actor.silenceTurns > 0;

      let resolvedAction: ActionKind = action;
      if (isSilenced && (resolvedAction === 'ACTIVE' || resolvedAction === 'ULTIMATE')) {
        resolvedAction = 'BASIC';
        spawnPopup(actor.uid, 'SILENCED', 'damage');
      }
      if (resolvedAction === 'ACTIVE' && apRef.current < activeApCost) {
        resolvedAction = 'BASIC';
      }

      // Start-of-turn Burn tick on hero
      if (actor.burnTurns > 0) {
        const burnDmg = Math.max(15, Math.round(actor.maxHp * 0.05));
        actor.hp = Math.max(0, actor.hp - burnDmg);
        spawnPopup(actor.uid, `BURN -${burnDmg}`, 'damage');
        if (actor.hp <= 0) {
          const deadUnits = all.map((u, i) => (i === idx ? actor : { ...u }));
          unitsRef.current = deadUnits;
          setUnits(deadUnits);
          pushLog(`🔥 ${actor.name} พ่ายแพ้จากสถานะ Burn!`);
          if (!deadUnits.some((u) => u.side === 'HERO' && u.hp > 0)) {
            window.setTimeout(() => finishBattle('DEFEAT'), 360);
          } else {
            timerRef.current = window.setTimeout(next, Math.round(320 / speedRef.current));
          }
          return;
        }
      }

      const teamAuras = computeTeamAuraSummary(all.filter((u) => u.side === 'HERO' && u.hp > 0));
      const skillScale = 1 + ((prog?.skillLevel || 1) - 1) * 0.08;
      const atkDebuffPct = actor.atkDebuffTurns > 0 ? actor.atkDebuffPct : 0;
      const atkBonus = Math.max(
        0.4,
        1 + (actor.atkBuffPct + teamAuras.atkPct - atkDebuffPct) / 100
      );
      const effAtk = actor.atk * atkBonus;

      const skill =
        resolvedAction === 'ULTIMATE'
          ? effSkills.ultimateSkill
          : resolvedAction === 'ACTIVE'
            ? effSkills.activeSkill
            : effSkills.basicSkill;

      const passiveCritAdd =
        (char.id === 'PR-020M' ? 0.15 : 0) +
        (actor.critBuffTurns > 0 ? actor.critBuffPct / 100 : 0) +
        teamAuras.critPct / 100 +
        (skill.bonusCritRatePct ?? 0) / 100;
      const critChance = Math.min(0.95, (actor.critRatePct ?? 16) / 100 + blessingTotals.critPct / 100 + passiveCritAdd);
      const critMult = ((actor.critDmgPct ?? 150) + teamAuras.critDmgPct) / 100;

      const formDef = actor.formMode === 'FINAL' ? getRiderFormDef(char.id) : null;
      const displaySkillName =
        formDef && resolvedAction === 'ULTIMATE'
          ? formDef.enhancedUltimateName
          : formDef && resolvedAction === 'ACTIVE'
            ? formDef.enhancedSkillName
            : skill.name;
      const formUltMult =
        formDef && resolvedAction === 'ULTIMATE' ? 1 + formDef.enhancedUltimateMultBonus : 1;

      const spdScale = speedRef.current;
      const isOffensiveSkill = skill.target === 'ALL_ENEMIES' || skill.target === 'SINGLE_ENEMY';

      // Turn-start Relic 4-Pc effects (Hibiki 4-Pc + cooldown ticks)
      const turnStartAll = all.map((u, i) => (i === idx ? actor : { ...u }));
      const turnRelicRes = applyTurnStartRelicEffects(turnStartAll, actor.uid, relicTriggerRef.current);
      if (turnRelicRes.popups.length > 0 || turnRelicRes.logs.length > 0) {
        turnStartAll.splice(0, turnStartAll.length, ...turnRelicRes.units);
        actor = turnStartAll[idx];
        turnRelicRes.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
        turnRelicRes.logs.forEach((l) => pushLog(l));
      }

      // Start-of-turn Regen / HoT & Recovery Aura ticks
      const totalRegenPct = (actor.regenTurns > 0 ? actor.regenPct : 0) + teamAuras.regenPct;
      const regenMult = 1 + (actor.relicBonuses?.regenEffPct || 0) / 100;
      const startTurnHeal =
        totalRegenPct > 0 && actor.hp < actor.maxHp
          ? Math.max(12, Math.round(((actor.maxHp * totalRegenPct) / 100) * regenMult))
          : 0;
      if (startTurnHeal > 0) {
        spawnPopup(actor.uid, `+${startTurnHeal} HoT`, 'heal');
      }

      // GUARD immediate path
      if (resolvedAction === 'GUARD') {
        soundFx.buff('sfx');
        apRef.current = Math.min(MAX_TEAM_AP, apRef.current + 1);
        setTeamAp(apRef.current);
        const guardShield = Math.round(actor.maxHp * 0.14);
        const enRegenMultG = 1 + (actor.relicBonuses?.energyRegenEffPct || 0) / 100;
        const nextUnits = turnStartAll.map((u, i) => (i === idx ? { ...actor } : { ...u }));
        let updatedGuard = {
          ...nextUnits[idx],
          hp: Math.min(nextUnits[idx].maxHp, nextUnits[idx].hp + startTurnHeal),
          energy: Math.min(
            100,
            nextUnits[idx].energy + Math.round((25 + (nextUnits[idx].energyRegenTurns > 0 ? nextUnits[idx].energyRegenAmt : 0)) * enRegenMultG)
          ),
          defBuffPct: Math.max(nextUnits[idx].defBuffPct, 25),
          defBuffTurns: 2,
          shieldHp: Math.max(nextUnits[idx].shieldHp, guardShield),
          maxShieldHp: Math.max(nextUnits[idx].maxShieldHp, guardShield),
          atkBuffTurns: Math.max(0, nextUnits[idx].atkBuffTurns - 1),
          spdBuffTurns: Math.max(0, nextUnits[idx].spdBuffTurns - 1),
          critBuffTurns: Math.max(0, nextUnits[idx].critBuffTurns - 1),
          regenTurns: Math.max(0, nextUnits[idx].regenTurns - 1),
          energyRegenTurns: Math.max(0, nextUnits[idx].energyRegenTurns - 1),
          immunityTurns: Math.max(0, nextUnits[idx].immunityTurns - 1),
          invincibleTurns: Math.max(0, nextUnits[idx].invincibleTurns - 1),
          defDebuffTurns: Math.max(0, nextUnits[idx].defDebuffTurns - 1),
          skillCooldown: Math.max(0, nextUnits[idx].skillCooldown - 1),
        };
        if (updatedGuard.atkBuffTurns === 0) updatedGuard.atkBuffPct = 0;
        if (updatedGuard.spdBuffTurns === 0) updatedGuard.spdBuffPct = 0;
        if (updatedGuard.critBuffTurns === 0) updatedGuard.critBuffPct = 0;
        if (updatedGuard.regenTurns === 0) updatedGuard.regenPct = 0;
        if (updatedGuard.energyRegenTurns === 0) updatedGuard.energyRegenAmt = 0;
        if (updatedGuard.defDebuffTurns === 0) updatedGuard.defDebuffPct = 0;
        updatedGuard = decayExtendedTrackers(updatedGuard);
        nextUnits[idx] = updatedGuard;
        unitsRef.current = nextUnits;
        setUnitAnim(actor.uid, 'SKILL', Math.round(520 / spdScale));
        spawnPopup(actor.uid, `SHLD+${guardShield} · +1 AP`, 'buff');
        spawnVfx(actor.uid, 'SHIELD');
        pushLog(`🛡 ${actor.name} Guard (Shield +${guardShield}, DEF +25%, +1 AP)`);

        timerRef.current = window.setTimeout(() => {
          if (outcomeRef.current !== 'FIGHTING') return;
          next();
        }, Math.round(560 / spdScale));
        return;
      }

      // Prepare actor AP / Energy / Cooldowns
      const preUnits = turnStartAll.map((u, i) => (i === idx ? { ...actor } : { ...u }));
      if (startTurnHeal > 0) {
        preUnits[idx].hp = Math.min(preUnits[idx].maxHp, preUnits[idx].hp + startTurnHeal);
      }
      const enRegenMult = 1 + (actor.relicBonuses?.energyRegenEffPct || 0) / 100;
      if (preUnits[idx].energyRegenTurns > 0) {
        preUnits[idx].energy = Math.min(100, preUnits[idx].energy + Math.round(preUnits[idx].energyRegenAmt * enRegenMult));
      }
      if (resolvedAction === 'BASIC') {
        apRef.current = Math.min(MAX_TEAM_AP, apRef.current + getBasicSkillApGain(skill));
        const basicEnMult = 1 + ((actor.relicBonuses?.basicEnergyGainPct || 0) + (actor.relicBonuses?.energyRegenEffPct || 0)) / 100;
        preUnits[idx].energy = Math.min(100, preUnits[idx].energy + Math.round((skill.energyGain ?? 25) * basicEnMult));
      } else if (resolvedAction === 'ACTIVE') {
        apRef.current = Math.max(0, apRef.current - activeApCost);
        preUnits[idx].energy = Math.min(100, preUnits[idx].energy + Math.round((skill.energyGain ?? 35) * enRegenMult));
        preUnits[idx].skillCooldown = 1;
      } else {
        preUnits[idx].energy = 0;
        if ((skill.apDelta ?? 0) > 0) {
          apRef.current = Math.min(MAX_TEAM_AP, apRef.current + skill.apDelta!);
          spawnPopup(actor.uid, `+${skill.apDelta} AP`, 'buff');
        }
      }
      setTeamAp(apRef.current);

      let decayed = {
        ...preUnits[idx],
        atkBuffTurns: Math.max(0, preUnits[idx].atkBuffTurns - 1),
        defBuffTurns: Math.max(0, preUnits[idx].defBuffTurns - 1),
        spdBuffTurns: Math.max(0, preUnits[idx].spdBuffTurns - 1),
        critBuffTurns: Math.max(0, preUnits[idx].critBuffTurns - 1),
        regenTurns: Math.max(0, preUnits[idx].regenTurns - 1),
        energyRegenTurns: Math.max(0, preUnits[idx].energyRegenTurns - 1),
        immunityTurns: Math.max(0, preUnits[idx].immunityTurns - 1),
        invincibleTurns: Math.max(0, preUnits[idx].invincibleTurns - 1),
        defDebuffTurns: Math.max(0, preUnits[idx].defDebuffTurns - 1),
      };
      if (decayed.atkBuffTurns === 0) decayed.atkBuffPct = 0;
      if (decayed.defBuffTurns === 0) decayed.defBuffPct = 0;
      if (decayed.spdBuffTurns === 0) decayed.spdBuffPct = 0;
      if (decayed.critBuffTurns === 0) decayed.critBuffPct = 0;
      if (decayed.regenTurns === 0) decayed.regenPct = 0;
      if (decayed.energyRegenTurns === 0) decayed.energyRegenAmt = 0;
      if (decayed.defDebuffTurns === 0) decayed.defDebuffPct = 0;
      if (resolvedAction !== 'ACTIVE') {
        decayed.skillCooldown = Math.max(0, decayed.skillCooldown - 1);
      }
      decayed = decayExtendedTrackers(decayed);
      preUnits[idx] = decayed;
      unitsRef.current = preUnits;

      const isCinematicUlt = resolvedAction === 'ULTIMATE' && hasCinematicUltimate(char.id);
      const allowUltAudio =
        resolvedAction === 'ULTIMATE'
          ? soundFx.shouldPlayUltimateAudio(ultAudioUsedInStageRef.current)
          : true;
      if (resolvedAction === 'ULTIMATE') {
        ultAudioUsedInStageRef.current = true;
      }

      const oooHitIdx =
        char.id === 'PR-005'
          ? (oooHitCountRef.current[actor.uid] = (oooHitCountRef.current[actor.uid] || 0) + 1)
          : 0;

      const attackPalette = resolveRiderAttackPalette(char, actor.formMode || 'BASE');
      const attackVfxType = classifyAttackVfxType({
        actionType: resolvedAction,
        skill,
        skillName: displaySkillName,
        charDef: char,
      });

      // Multi-phase Pose Choreography
      if (resolvedAction === 'BASIC') {
        soundFx.attack();
        const basicPose =
          char.id === 'PR-005'
            ? resolveOooAttackAnim({ action: 'BASIC', hitCount: oooHitIdx, formMode: actor.formMode })
            : 'ATTACK';
        setUnitAnim(actor.uid, 'DASH', Math.round(280 / spdScale));
        if (isOffensiveSkill) {
          spawnAttackPhase(actor.uid, attackVfxType, attackPalette, 'START');
        }
        window.setTimeout(() => {
          if (outcomeRef.current !== 'FIGHTING') return;
          setUnitAnim(actor.uid, basicPose, Math.round(520 / spdScale));
          if (isOffensiveSkill) {
            spawnArenaAttack(attackVfxType, attackPalette, 'HERO_TO_ENEMY');
          }
        }, Math.round(120 / spdScale));
      } else if (resolvedAction === 'ACTIVE') {
        soundFx.skill();
        if (isOffensiveSkill) {
          setUnitAnim(actor.uid, 'DASH', Math.round(280 / spdScale));
          spawnAttackPhase(actor.uid, attackVfxType, attackPalette, 'START');
          window.setTimeout(() => {
            if (outcomeRef.current !== 'FIGHTING') return;
            setUnitAnim(actor.uid, 'SLASH', Math.round(520 / spdScale));
            spawnArenaAttack(attackVfxType, attackPalette, 'HERO_TO_ENEMY');
            triggerArenaImpact({
              shake: skill.target === 'ALL_ENEMIES' && skill.multiplier > 0,
            });
          }, Math.round(120 / spdScale));
        } else {
          setUnitAnim(actor.uid, 'SKILL', Math.round(540 / spdScale));
        }
      } else if (!isCinematicUlt) {
        if (allowUltAudio) {
          soundFx.ultimate();
        }
        setUnitAnim(actor.uid, 'SKILL', Math.round(380 / spdScale));
        if (isOffensiveSkill) {
          spawnAttackPhase(actor.uid, attackVfxType, attackPalette, 'START');
          window.setTimeout(() => {
            if (outcomeRef.current !== 'FIGHTING') return;
            setUnitAnim(actor.uid, 'FINISHER', Math.round(640 / spdScale));
            spawnArenaAttack(attackVfxType, attackPalette, 'HERO_TO_ENEMY');
            triggerArenaImpact({
              shake: true,
              flash: 'amber',
            });
          }, Math.round(200 / spdScale));
        } else {
          triggerArenaImpact({ shake: true, flash: 'amber' });
        }
      } else {
        setUnitAnim(actor.uid, 'SKILL', Math.round(600 / spdScale));
      }

      const contactDelayMs = Math.round(
        (resolvedAction === 'ULTIMATE' && isOffensiveSkill ? 350 : isOffensiveSkill ? 210 : 140) / spdScale
      );

      const resolveImpactAndAdvance = (contactDelay: number, turnEndDelay: number) => {
        window.setTimeout(() => {
          if (outcomeRef.current !== 'FIGHTING') return;
        let nextUnits = unitsRef.current.map((u) => ({ ...u }));
        let dmgSum = 0;
        let consumedStacks = 0;
        const isSupportTarget = !isOffensiveSkill;

        if (isSupportTarget && skill.explicitEffectsOnly) {
          soundFx.buff('sfx');
          spawnVfx(actor.uid, 'SHIELD');
          pushLog(`✦ ${actor.name} ใช้ ${displaySkillName}`);
        } else if (skill.target === 'TEAM_HEAL') {
          soundFx.buff('sfx');
          let sampleHeal = 0;
          nextUnits = nextUnits.map((u) => {
            if (u.side === 'HERO' && u.hp > 0) {
              const healAmt = Math.round((effAtk * 1.15 + u.maxHp * 0.14) * ((skill.healPercent || 22) / 22));
              sampleHeal = healAmt;
              spawnPopup(u.uid, `+${healAmt} · CLEANSE · HoT`, 'heal');
              spawnVfx(u.uid, 'SHIELD');
              return {
                ...u,
                hp: Math.min(u.maxHp, u.hp + healAmt),
                defDebuffPct: 0,
                defDebuffTurns: 0,
                regenPct: Math.max(u.regenPct, 8),
                regenTurns: Math.max(u.regenTurns, 2),
              };
            }
            return u;
          });
          pushLog(`💚 ${actor.name} ใช้ ${displaySkillName} ฟื้นฟูทีม +${sampleHeal} · Cleanse & HoT 2T`);
        } else if (skill.target === 'TEAM_DEF_BUFF' || skill.target === 'TEAM_ATK_BUFF' || skill.target === 'SELF_SHIELD') {
          soundFx.buff('sfx');
          const pct = skill.buffPercent || 22;
          const turns = skill.buffTurns || 2;
          nextUnits = nextUnits.map((u) => {
            if (u.side !== 'HERO' || u.hp <= 0) return u;
            if (skill.target === 'SELF_SHIELD' && u.uid !== actor.uid) return u;
            spawnVfx(u.uid, 'SHIELD');
            if (skill.target === 'TEAM_ATK_BUFF') {
              spawnPopup(u.uid, `ATK+${pct}% · CRIT+15%`, 'buff');
              return {
                ...u,
                atkBuffPct: Math.max(u.atkBuffPct, pct),
                atkBuffTurns: turns,
                spdBuffPct: Math.max(u.spdBuffPct, 15),
                spdBuffTurns: turns,
                critBuffPct: Math.max(u.critBuffPct, 15),
                critBuffTurns: turns,
              };
            }
            const shieldAmt = Math.round(u.maxHp * 0.24);
            spawnPopup(u.uid, `SHLD+${shieldAmt} · DEF+${pct}%`, 'buff');
            return {
              ...u,
              defBuffPct: Math.max(u.defBuffPct, pct),
              defBuffTurns: turns,
              shieldHp: Math.max(u.shieldHp, shieldAmt),
              maxShieldHp: Math.max(u.maxShieldHp, shieldAmt),
              immunityTurns: Math.max(u.immunityTurns, skill.target === 'TEAM_DEF_BUFF' ? 2 : 1),
            };
          });
          pushLog(`✦ ${actor.name} ใช้ ${displaySkillName}`);
        } else {
          const aliveHeroesNow = nextUnits.filter((u) => u.side === 'HERO' && u.hp > 0);
          const aliveEnemies = nextUnits.filter((u) => u.side === 'ENEMY' && u.hp > 0);
          const targets =
            skill.target === 'ALL_ENEMIES'
              ? aliveEnemies.slice(0, skill.maxTargets ?? aliveEnemies.length)
              : aliveEnemies.length > 0
                ? [[...aliveEnemies].sort((a, b) => a.hp - b.hp)[0]]
                : [];

          const totalMult = skill.multiplier * formUltMult;
          const heroVfx = getElementVfxKind(char.element, false);
          let anyCrit = false;

          if (totalMult <= 0) {
            soundFx.buff('sfx');
            targets.forEach((t) => {
              const tIdx = nextUnits.findIndex((u) => u.uid === t.uid);
              if (tIdx === -1) return;
              const deb = applyHitDebuffsToTarget(nextUnits[tIdx], skill, MODE_UNIT_ADAPTER);
              nextUnits[tIdx] = deb.next;
              spawnAttackPhase(t.uid, 'DEBUFF_SUPPORT_ATTACK', attackPalette, 'IMPACT_END');
              if (deb.tags.length > 0) spawnPopup(t.uid, deb.tags.join(' '), 'damage');
            });
            pushLog(`✦ ${actor.name} ใช้ ${displaySkillName}`);
          } else {
            soundFx.hit();
            targets.forEach((t, targetOrder) => {
              const tIdx = nextUnits.findIndex((u) => u.uid === t.uid);
              if (tIdx === -1) return;
              const isCrit = Math.random() < critChance;
              if (isCrit) anyCrit = true;
              const targetEl = t.enemyDef?.element || t.charDef?.element;
              const cond = computeConditionalDamageMult({
                actor,
                target: nextUnits[tIdx],
                allies: aliveHeroesNow,
                enemies: aliveEnemies,
                skill,
                isUltimate: resolvedAction === 'ULTIMATE',
              });
              consumedStacks = Math.max(consumedStacks, cond.consumedStacks);
              const targetBefore = nextUnits[tIdx];
              const wasDebuffedBefore = targetBefore.defDebuffTurns > 0 || targetBefore.atkDebuffTurns > 0 || targetBefore.spdDebuffTurns > 0 || targetBefore.burnTurns > 0 || targetBefore.vulnTurns > 0 || targetBefore.silenceTurns > 0;
              const wasBurningBefore = targetBefore.burnTurns > 0;
              const wasDefDownBefore = targetBefore.defDebuffTurns > 0;
              const wasMarkedBefore = targetBefore.vulnTurns > 0;
              const hadBuffBefore = targetBefore.atkBuffTurns > 0 || targetBefore.defBuffTurns > 0 || targetBefore.spdBuffTurns > 0 || targetBefore.shieldHp > 0;
              const rb = actor.relicBonuses;
              const bonusDefPen = rb?.defPenPct || 0;
              const relicDmgMult =
                1 +
                (wasDebuffedBefore ? (rb?.debuffedDmgPct || 0) : 0) / 100 +
                (wasBurningBefore ? (rb?.burnDmgPct || 0) : 0) / 100 +
                ((skill.hits ?? 1) > 1 ? (rb?.multiHitDmgPct || 0) : 0) / 100 +
                (getEffectiveUnitSpd(actor) > getEffectiveUnitSpd(targetBefore) ? (rb?.spdDiffDmgPct || 0) : 0) / 100;
              const dmgRes = computeFinalElementalDamage({
                atk: effAtk,
                skillMult: totalMult,
                defenderDef: t.def,
                defDebuffPct: t.defDebuffPct || 0,
                ignoreDefPct: (skill.ignoreDefPct || 0) + bonusDefPen,
                attackerElement: char.element,
                defenderElement: targetEl,
                critMult: isCrit ? critMult : 1,
                extraMult: skillScale * cond.mult * relicDmgMult,
                minDamageFloor: 15,
              });
              const elMult = dmgRes.matchup.multiplier;
              const elTag = dmgRes.matchup.relation === 'OPPOSITE' ? 'COUNTER! ' : elMult >= 1.5 ? 'WEAK! ' : elMult < 1 ? 'RESIST ' : '';
              const dmg = dmgRes.damage;
              let followUpDmg = 0;
              if (skill.followUpMult && skill.followUpMult > 0) {
                const fuMult = 1 + (rb?.followUpDmgPct || 0) / 100;
                followUpDmg = computeFinalElementalDamage({
                  atk: effAtk,
                  skillMult: skill.followUpMult,
                  defenderDef: t.def,
                  defDebuffPct: t.defDebuffPct || 0,
                  ignoreDefPct: (skill.ignoreDefPct || 0) + bonusDefPen,
                  attackerElement: char.element,
                  defenderElement: targetEl,
                  extraMult: fuMult * skillScale,
                  minDamageFloor: 10,
                }).damage;
              }
              let combined = dmg + followUpDmg;
              const deb = applyHitDebuffsToTarget(
                { ...nextUnits[tIdx], hp: Math.max(0, nextUnits[tIdx].hp - combined), anim: 'DAMAGE' as const },
                skill,
                MODE_UNIT_ADAPTER
              );
              nextUnits[tIdx] = deb.next;
              const appliedDefDown = Boolean(skill.enemyDefDownPct && skill.enemyDefDownPct > 0);
              const postHit = applyPostHitRelicEffects({
                units: nextUnits,
                actorUid: actor.uid,
                targetUid: t.uid,
                actionType: resolvedAction === 'ULTIMATE' ? 'ULTIMATE' : resolvedAction === 'ACTIVE' ? 'ACTIVE' : 'BASIC',
                isCrit,
                wasDebuffedBefore,
                wasBurningBefore,
                wasDefDownBefore,
                wasMarkedBefore,
                hadBuffBefore,
                dispelledCount: deb.dispelled,
                appliedDefDown,
                targetCount: targets.length,
                adapter: MODE_UNIT_ADAPTER,
                state: relicTriggerRef.current,
                lifestealPct: rb?.lifestealPct || 0,
                damageDealt: combined,
              });
              nextUnits = postHit.units;
              if (postHit.bonusDamage > 0) {
                const bonusIdx = nextUnits.findIndex((u) => u.uid === t.uid);
                if (bonusIdx !== -1) {
                  nextUnits[bonusIdx] = {
                    ...nextUnits[bonusIdx],
                    hp: Math.max(0, nextUnits[bonusIdx].hp - postHit.bonusDamage),
                  };
                  combined += postHit.bonusDamage;
                }
              }
              postHit.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
              postHit.logs.forEach((l) => pushLog(l));
              dmgSum += combined;
              const isKill = nextUnits[tIdx].hp <= 0;
              const isOverkill = isKill && (combined - t.hp) / Math.max(1, t.maxHp) >= 0.25;
              const isLastEnemy = isKill && nextUnits.filter((u) => u.side === 'ENEMY' && u.hp > 0).length === 0;
              const impactType = resolveImpactAttackVfxType(attackVfxType, {
                isCrit,
                isKill,
                isOverkill,
                isLastEnemy,
              });
              setUnitAnim(t.uid, 'DAMAGE', Math.round(380 / spdScale));
              const hitsTag = skill.hits && skill.hits > 1 ? ` x${skill.hits}` : '';
              const debTag = deb.tags.length > 0 ? ` ${deb.tags[0]}` : '';
              spawnPopup(
                t.uid,
                `${isCrit ? 'CRIT! ' : elTag}-${dmg}${hitsTag}${debTag}`,
                isCrit ? 'crit' : 'damage'
              );
              if (followUpDmg > 0) {
                window.setTimeout(() => spawnPopup(t.uid, `VICE -${followUpDmg}`, 'damage'), 140);
              }
              spawnAttackPhase(t.uid, impactType, attackPalette, 'IMPACT_END');
              if (char.id === 'PR-005') {
                spawnVfx(
                  t.uid,
                  resolveOooOnHitVfxKind({
                    action: resolvedAction === 'ULTIMATE' ? 'ULTIMATE' : resolvedAction === 'ACTIVE' ? 'ACTIVE' : 'BASIC',
                    formMode: actor.formMode,
                    isCrit,
                    isWeak: elMult > 1,
                    hitIndex: oooHitIdx,
                    targetIndex: targetOrder,
                  })
                );
              }
            });
            if (anyCrit && resolvedAction === 'BASIC') {
              triggerArenaImpact({ shake: true });
            }
            pushLog(`⚔ ${actor.name} ใช้ ${displaySkillName} สร้างความเสียหาย ${dmgSum.toLocaleString()}`);
          }
        }

        if (skill.grantsSelfInvincibleTurns && skill.grantsSelfInvincibleTurns > 0) {
          const aIdx = nextUnits.findIndex((u) => u.uid === actor.uid);
          if (aIdx !== -1 && nextUnits[aIdx].hp > 0) {
            const aegisShield = Math.round(nextUnits[aIdx].maxHp * 0.35);
            nextUnits[aIdx] = {
              ...nextUnits[aIdx],
              invincibleTurns: Math.max(nextUnits[aIdx].invincibleTurns, skill.grantsSelfInvincibleTurns),
              immunityTurns: Math.max(nextUnits[aIdx].immunityTurns, 2),
              shieldHp: Math.max(nextUnits[aIdx].shieldHp, aegisShield),
              maxShieldHp: Math.max(nextUnits[aIdx].maxShieldHp, aegisShield),
              energyRegenAmt: Math.max(nextUnits[aIdx].energyRegenAmt, 15),
              energyRegenTurns: Math.max(nextUnits[aIdx].energyRegenTurns, 2),
            };
            spawnVfx(actor.uid, 'SHIELD');
            spawnPopup(actor.uid, 'AEGIS · INVINCIBLE!', 'buff');
            pushLog(`★ ${actor.name} เข้าสู่สถานะอมตะ MUTEKI + Aegis Shield (${skill.grantsSelfInvincibleTurns} เทิร์น)!`);
          }
        }

        const util = applySkillUtilityEffects({
          units: nextUnits,
          actorUid: actor.uid,
          skill,
          adapter: MODE_UNIT_ADAPTER,
          totalDamageDealt: dmgSum,
          isSupportAction: isSupportTarget,
          consumedStacks,
          isUltimate: resolvedAction === 'ULTIMATE',
        });
        nextUnits = util.units;
        util.popups.forEach((p) => spawnPopup(p.uid, p.text, popupKindToTone(p.kind)));
        util.logs.forEach((l) => pushLog(l));
        if (util.bonusApDelta !== 0) {
          apRef.current = Math.max(0, Math.min(MAX_TEAM_AP, apRef.current + util.bonusApDelta));
          setTeamAp(apRef.current);
        }
        if (util.extraTurnUid) {
          pendingBonusTurnUidRef.current = util.extraTurnUid;
        }
        if (util.advanceTeamPct > 0) {
          orderRef.current = reorderUidOrderAdvanceTeam(orderRef.current, cursorRef.current, nextUnits, 'HERO');
        }

        const postAction = applyPostActionRelicEffects({
          units: nextUnits,
          actorUid: actor.uid,
          actionType: resolvedAction === 'ULTIMATE' ? 'ULTIMATE' : resolvedAction === 'ACTIVE' ? 'ACTIVE' : 'BASIC',
          didHealAlly: skill.target === 'TEAM_HEAL' || Boolean(skill.healPercent && skill.healPercent > 0),
          didCleanseTeam: Boolean(skill.cleanseTeamDebuffs) || skill.target === 'TEAM_HEAL',
          didCleanseAlly: Boolean(skill.cleanseLowestAlly),
          didGrantShield: Boolean(skill.teamShieldPct || skill.selfShieldPct) || skill.target === 'TEAM_DEF_BUFF' || skill.target === 'SELF_SHIELD',
          didGrantAtkOrDefBuff: Boolean(skill.teamAtkBuffPercent || skill.teamDefBuffPct || skill.selfAtkBuffPct || skill.selfDefBuffPct) || skill.target === 'TEAM_ATK_BUFF' || skill.target === 'TEAM_DEF_BUFF',
          didAdvanceAction: util.advanceTeamPct > 0 || Boolean(skill.actionAdvanceAllyPct || skill.actionAdvanceTeamPct),
          didGrantDmgCut: Boolean(skill.teamDmgCutPct),
          didSpreadBuff: Boolean(skill.spreadBestAllyBuff),
          didGrantSpdBuff: Boolean(skill.teamSpdBuffPct || skill.selfSpdBuffPct),
          lastShieldAmount: Math.round(actor.maxHp * ((skill.teamShieldPct || skill.selfShieldPct || 16) / 100)),
          adapter: MODE_UNIT_ADAPTER,
          state: relicTriggerRef.current,
        });
        nextUnits = postAction.units;
        postAction.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));
        postAction.logs.forEach((l) => pushLog(l));

        const bonusApChance = actor.relicBonuses?.bonusApChancePct || 0;
        if (resolvedAction === 'BASIC' && bonusApChance > 0 && Math.random() * 100 < bonusApChance) {
          apRef.current = Math.min(MAX_TEAM_AP, apRef.current + 1);
          setTeamAp(apRef.current);
          spawnPopup(actor.uid, '+1 AP (RELIC)', 'buff');
        }

        if (dmgSum > 0) {
          damageRef.current += dmgSum;
          heroDmgRef.current[actor.uid] = (heroDmgRef.current[actor.uid] || 0) + dmgSum;
          setDamageDealt(damageRef.current);
          if (blessingTotals.lifestealPct > 0) {
            const hIdx = nextUnits.findIndex((u) => u.uid === actor.uid);
            if (hIdx !== -1) {
              const heal = Math.max(10, Math.round((dmgSum * blessingTotals.lifestealPct) / 100));
              nextUnits[hIdx].hp = Math.min(nextUnits[hIdx].maxHp, nextUnits[hIdx].hp + heal);
              spawnPopup(actor.uid, `+${heal}`, 'heal');
            }
          }
        }

        unitsRef.current = nextUnits;
        setUnits(nextUnits);

        const enemiesLeft = nextUnits.some((u) => u.side === 'ENEMY' && u.hp > 0);
        if (!enemiesLeft) {
          window.setTimeout(() => finishBattle('VICTORY'), Math.round(360 / spdScale));
        }
      }, contactDelay);

        timerRef.current = window.setTimeout(() => {
          if (outcomeRef.current !== 'FIGHTING') return;
          if (unitsRef.current.some((u) => u.side === 'ENEMY' && u.hp > 0)) {
            next();
          }
        }, turnEndDelay);
      };

      if (isCinematicUlt) {
        const aliveEnemies = unitsRef.current.filter((u) => u.side === 'ENEMY' && u.hp > 0);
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
          isRivalRider: u.isRivalRider,
        }));
        const targetUids = pickedTargets.map((u) => u.uid);
        const actorForm = actor.formMode || 'BASE';
        const explosionVariant: 'BASE' | 'MUTEKI' | 'ZEZTZ' =
          char.id === 'PR-L01'
            ? 'ZEZTZ'
            : char.id === 'PR-020M' || (char.id === 'PR-020' && actorForm === 'FINAL')
              ? 'MUTEKI'
              : 'BASE';
        const hasExternalExplosionTail =
          char.id === 'PR-L01' ||
          (char.id === 'PR-020' && actorForm !== 'FINAL') ||
          (char.id === 'PR-019' && actorForm !== 'FINAL') ||
          (char.id === 'PR-005' && actorForm !== 'FINAL') ||
          char.id === 'PR-011';

        setUltimateCutscene({
          charDef: char,
          formMode: actorForm,
          customImageUrl: actor.customImageUrl,
          skillName: displaySkillName,
          targetEnemies,
          targetUids,
          allowAudio: allowUltAudio,
          onDone: () => {
            setUltimateCutscene(null);
            if (outcomeRef.current !== 'FIGHTING') return;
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
            resolveImpactAndAdvance(Math.round(130 / s), Math.round(740 / s));
          },
        });
      } else {
        resolveImpactAndAdvance(
          contactDelayMs,
          Math.round((resolvedAction === 'ULTIMATE' && isOffensiveSkill ? 960 : resolvedAction === 'ACTIVE' && isOffensiveSkill ? 760 : 680) / spdScale)
        );
      }
    },
    [save.heroes, blessingTotals, finishBattle, pushLog, setUnitAnim, spawnArenaAttack, spawnAttackPhase, spawnBattleExplosion, spawnPopup, spawnVfx, triggerArenaImpact]
  );

  const executeEnemyAction = useCallback(
    (enemyUid: string, next: () => void) => {
      const all = unitsRef.current;
      const idx = all.findIndex((u) => u.uid === enemyUid);
      if (idx === -1 || all[idx].hp <= 0) {
        next();
        return;
      }
      const actor = { ...all[idx] };
      const aliveHeroes = all.filter((u) => u.side === 'HERO' && u.hp > 0);
      if (aliveHeroes.length === 0) {
        finishBattle('DEFEAT');
        return;
      }

      // Start-of-turn Burn tick on enemy
      if (actor.burnTurns > 0) {
        const burnDmg = Math.max(20, Math.round(actor.maxHp * (actor.enemyDef?.isBoss ? 0.035 : 0.07)));
        actor.hp = Math.max(0, actor.hp - burnDmg);
        damageRef.current += burnDmg;
        setDamageDealt(damageRef.current);
        spawnVfx(actor.uid, 'FLAME');
        spawnPopup(actor.uid, `BURN -${burnDmg}`, 'damage');
        pushLog(`🔥 ${actor.name} โดนดาเมจ Burn (-${burnDmg.toLocaleString()})`);
        if (actor.hp <= 0) {
          const deadUnits = all.map((u, i) => (i === idx ? actor : { ...u }));
          unitsRef.current = deadUnits;
          setUnits(deadUnits);
          if (!deadUnits.some((u) => u.side === 'ENEMY' && u.hp > 0)) {
            window.setTimeout(() => finishBattle('VICTORY'), Math.round(360 / speedRef.current));
          } else {
            timerRef.current = window.setTimeout(next, Math.round(340 / speedRef.current));
          }
          return;
        }
      }

      const wasSilenced = actor.silenceTurns > 0;
      const effEnemyAtk = actor.atk * Math.max(0.45, 1 - (actor.atkDebuffTurns > 0 ? actor.atkDebuffPct : 0) / 100);
      if (wasSilenced) {
        spawnPopup(actor.uid, 'SILENCED', 'damage');
      }
      const useSpecial = !wasSilenced && Math.random() < 0.38;
      const isAoe = Boolean(actor.enemyDef?.isBoss && useSpecial);
      const tauntingHeroes = aliveHeroes.filter((u) => u.tauntTurns > 0);
      const singlePool = tauntingHeroes.length > 0 ? tauntingHeroes : aliveHeroes;
      const targets = isAoe ? aliveHeroes : [singlePool[Math.floor(Math.random() * singlePool.length)]];
      const mult = useSpecial ? actor.enemyDef?.skillMultiplier || 1.45 : 1.0;

      const isEvoltoApex = isEvoltoBlackHoleBoss(actor.enemyDef);
      const shouldPlayEvoltoCutscene = isEvoltoApex && useSpecial && !evoltoUltShownRef.current;

      const executeEnemyHit = () => {
        if (outcomeRef.current !== 'FIGHTING') return;
        soundFx.hit();
        const nextUnits = unitsRef.current.map((u, i) => (i === idx ? { ...actor } : { ...u }));
        nextUnits[idx].anim = useSpecial ? (isEvoltoApex ? 'FINISHER' : 'SKILL') : 'ATTACK';

        const enemyAtkPalette = resolveRiderAttackPalette(
          actor.charDef,
          actor.formMode || 'BASE',
          actor.enemyDef?.element
        );
        const enemyAtkType: AttackVfxType = useSpecial
          ? isAoe
            ? 'AREA_ATTACK'
            : actor.enemyDef?.isBoss
              ? 'SPECIAL_ATTACK'
              : 'SKILL_ATTACK'
          : 'NORMAL_ATTACK';

        spawnAttackPhase(actor.uid, enemyAtkType, enemyAtkPalette, 'START', true);
        if (useSpecial) {
          spawnArenaAttack(enemyAtkType, enemyAtkPalette, 'ENEMY_TO_HERO');
          triggerArenaImpact({
            shake: Boolean(actor.enemyDef?.isBoss),
            flash: actor.enemyDef?.isBoss ? 'crimson' : undefined,
          });
        }

        if (nextUnits[idx].defDebuffTurns > 0) {
          nextUnits[idx].defDebuffTurns -= 1;
          if (nextUnits[idx].defDebuffTurns === 0) nextUnits[idx].defDebuffPct = 0;
        }
        nextUnits[idx] = decayExtendedTrackers(nextUnits[idx]);

        const enemyHitTeamAuras = computeTeamAuraSummary(aliveHeroes);
        targets.forEach((t) => {
        const tIdx = nextUnits.findIndex((u) => u.uid === t.uid);
        if (tIdx === -1) return;
        const heroTarget = nextUnits[tIdx];
        const targetProfile = heroTarget.charDef
          ? resolveRiderBuffProfile(heroTarget.charDef, heroTarget.formMode || 'BASE')
          : null;
        if (heroTarget.invincibleTurns > 0) {
          nextUnits[tIdx] = {
            ...heroTarget,
            energy: Math.min(100, heroTarget.energy + 10),
            anim: 'DAMAGE',
          };
          spawnPopup(t.uid, 'INVINCIBLE! 0 DMG', 'buff');
          spawnVfx(t.uid, 'SHIELD');
          return;
        }
        const effDef = t.def * (1 + (t.defBuffPct + enemyHitTeamAuras.defPct) / 100);
        const isBossAttacker = Boolean(actor.enemyDef?.isBoss);
        const ryuki4PcCut = heroTarget.hp / Math.max(1, heroTarget.maxHp) < 0.5 && has4PcSet(heroTarget.relic4PcSets, 'ryuki-dragvisor') ? 0.15 : 0;
        const bossCut = isBossAttacker ? (heroTarget.relicBonuses?.bossDmgCutPct || 0) / 100 : 0;
        const dmgCut =
          (targetProfile?.passive === 'IRON_BODY' ? 0.12 : 0) +
          enemyHitTeamAuras.dmgReductionPct / 100 +
          (heroTarget.dmgCutTurns > 0 ? heroTarget.dmgCutPct / 100 : 0) +
          bossCut +
          ryuki4PcCut;
        const enemyDmgRes = computeFinalElementalDamage({
          atk: effEnemyAtk,
          skillMult: mult * (isAoe ? 0.72 : 1),
          defenderDef: effDef,
          attackerElement: actor.enemyDef?.element || actor.charDef?.element,
          defenderElement: heroTarget.charDef?.element,
          extraMult: Math.max(0.35, 1 - dmgCut),
          minDamageFloor: 10,
        });
        const rawDmg = enemyDmgRes.damage;
        const shieldRes = applyShieldDamageAbsorption(heroTarget.shieldHp, rawDmg);
        const gaugeGuardBonusEn = heroTarget.gaugeGuard && shieldRes.absorbed > 0 ? 10 : 0;
        let nextHp = Math.max(0, heroTarget.hp - shieldRes.remainingDmg);

        let extraLifeLeft = heroTarget.extraLife;
        if (nextHp === 0 && extraLifeLeft) {
          nextHp = Math.max(60, Math.round(heroTarget.maxHp * 0.4));
          extraLifeLeft = false;
          spawnPopup(t.uid, `EXTRA LIFE +${nextHp}!`, 'heal');
        }

        let revived = heroTarget.reviveUsed;
        if (nextHp === 0 && !revived && targetProfile?.passive === 'FINAL_FORM_REVIVE') {
          nextHp = Math.max(60, Math.round(heroTarget.maxHp * 0.35));
          revived = true;
          spawnPopup(t.uid, `AUTO-REVIVE +${nextHp}!`, 'heal');
        }

        nextUnits[tIdx] = {
          ...heroTarget,
          hp: nextHp,
          shieldHp: shieldRes.nextShieldHp,
          gaugeGuard: shieldRes.nextShieldHp > 0 ? heroTarget.gaugeGuard : false,
          extraLife: extraLifeLeft,
          reviveUsed: revived,
          energy: Math.min(100, heroTarget.energy + (shieldRes.absorbed > 0 ? 18 : 10) + gaugeGuardBonusEn),
          anim: 'DAMAGE',
        };
        if (shieldRes.absorbed > 0 && shieldRes.remainingDmg === 0) {
          spawnPopup(
            t.uid,
            gaugeGuardBonusEn > 0 ? `GUARD -${shieldRes.absorbed} +10 EN` : `SHIELD -${shieldRes.absorbed}`,
            'buff'
          );
          spawnVfx(t.uid, 'SHIELD');
        } else {
          spawnPopup(
            t.uid,
            shieldRes.absorbed > 0 ? `-${shieldRes.remainingDmg} (SHLD-${shieldRes.absorbed})` : `-${shieldRes.remainingDmg}`,
            'damage'
          );
          spawnAttackPhase(t.uid, enemyAtkType, enemyAtkPalette, 'IMPACT_END', true);
        }

        // Reflect Barrier (Mao Prism Barrier)
        if (heroTarget.reflectTurns > 0 && heroTarget.reflectPct > 0 && rawDmg > 0 && nextUnits[idx].hp > 0) {
          const reflectDmg = Math.max(12, Math.round((rawDmg * heroTarget.reflectPct) / 100));
          nextUnits[idx] = {
            ...nextUnits[idx],
            hp: Math.max(0, nextUnits[idx].hp - reflectDmg),
            anim: 'DAMAGE',
          };
          damageRef.current += reflectDmg;
          heroDmgRef.current[t.uid] = (heroDmgRef.current[t.uid] || 0) + reflectDmg;
          setDamageDealt(damageRef.current);
          spawnPopup(actor.uid, `REFLECT -${reflectDmg}`, 'damage');
        }

        const defRelicRes = applyOnHitRelicDefenses({
          defender: nextUnits[tIdx],
          attacker: nextUnits[idx],
          shieldWasHit: shieldRes.absorbed > 0,
          state: relicTriggerRef.current,
        });
        nextUnits[tIdx] = defRelicRes.nextDefender;
        nextUnits[idx] = defRelicRes.nextAttacker;
        if (defRelicRes.crystalCounterDmg > 0) {
          damageRef.current += defRelicRes.crystalCounterDmg;
          heroDmgRef.current[t.uid] = (heroDmgRef.current[t.uid] || 0) + defRelicRes.crystalCounterDmg;
          setDamageDealt(damageRef.current);
        }
        defRelicRes.popups.forEach((p) => spawnPopup(p.uid, p.text, p.kind));

        // Counter Stance (Kabuto Ult guaranteed) or Passive Rider Counter (35%)
        const guaranteedCounter = heroTarget.counterTurns > 0;
        const passiveCounter = !guaranteedCounter && targetProfile?.passive === 'RIDER_COUNTER' && Math.random() < 0.35;
        if (nextHp > 0 && (guaranteedCounter || passiveCounter) && nextUnits[idx].hp > 0) {
          const counterBonusMult = 1 + (heroTarget.relicBonuses?.counterDmgPct || 0) / 100;
          const counterDmg = Math.max(25, Math.round(nextUnits[tIdx].atk * (guaranteedCounter ? 1.0 : 0.55) * counterBonusMult));
          nextUnits[idx] = {
            ...nextUnits[idx],
            hp: Math.max(0, nextUnits[idx].hp - counterDmg),
            anim: 'DAMAGE',
          };
          damageRef.current += counterDmg;
          heroDmgRef.current[t.uid] = (heroDmgRef.current[t.uid] || 0) + counterDmg;
          setDamageDealt(damageRef.current);
          spawnPopup(actor.uid, `COUNTER -${counterDmg}`, 'crit');
          const counterPal = resolveRiderAttackPalette(t.charDef, t.formMode || 'BASE');
          spawnAttackPhase(actor.uid, 'CRITICAL_HIT', counterPal, 'IMPACT_END');
          if (t.charDef?.id === 'PR-005') {
            spawnVfx(actor.uid, 'OOO_TORA_CLAW');
          }
        }
      });

        pushLog(`💥 ${actor.name} โจมตี${isAoe ? 'หมู่' : ''}!`);
        unitsRef.current = nextUnits;
        setUnits(nextUnits);

        const enemiesLeft = nextUnits.some((u) => u.side === 'ENEMY' && u.hp > 0);
        const heroesLeft = nextUnits.some((u) => u.side === 'HERO' && u.hp > 0);
        timerRef.current = window.setTimeout(() => {
          unitsRef.current = unitsRef.current.map((u) => ({ ...u, anim: 'IDLE' }));
          setUnits(unitsRef.current);
          if (!enemiesLeft) {
            finishBattle('VICTORY');
            return;
          }
          if (!heroesLeft) {
            finishBattle('DEFEAT');
            return;
          }
          next();
        }, Math.round(460 / speedRef.current));
      };

      if (shouldPlayEvoltoCutscene && actor.enemyDef) {
        evoltoUltShownRef.current = true;
        const primaryHero = targets[0] || aliveHeroes[0];
        setEvoltoCutscene({
          bossName: actor.name,
          skillName: 'SINGULARITY COLLAPSE',
          enemyDef: actor.enemyDef,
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
            executeEnemyHit();
          },
        });
      } else {
        executeEnemyHit();
      }
    },
    [
      finishBattle,
      pushLog,
      spawnPopup,
      spawnVfx,
      triggerArenaImpact,
    ]
  );

  const chooseAutoAction = useCallback((hero: CombatUnit): ActionKind => {
    if (hero.silenceTurns > 0) return 'BASIC';
    if (hero.energy >= 100) return 'ULTIMATE';
    const activeCost = hero.charDef
      ? getActiveSkillApCost(getEffectiveSkills(hero.charDef, hero.formMode || 'BASE').activeSkill)
      : 1;
    if (apRef.current >= activeCost && hero.skillCooldown === 0) return 'ACTIVE';
    return 'BASIC';
  }, []);

  const stepTurn = useCallback(
    (idx: number, rnd: number) => {
      if (outcomeRef.current !== 'FIGHTING') return;
      if (pausedRef.current) {
        cursorRef.current = idx;
        roundRef.current = rnd;
        return;
      }

      if (pendingBonusTurnUidRef.current) {
        const bonusUid = pendingBonusTurnUidRef.current;
        pendingBonusTurnUidRef.current = null;
        const bonusUnit = unitsRef.current.find((u) => u.uid === bonusUid && u.hp > 0);
        if (bonusUnit) {
          setActiveUid(bonusUid);
          const resumeRegular = () => stepTurnRef.current(idx, rnd);
          if (bonusUnit.side === 'HERO') {
            if (!autoRef.current) {
              manualAdvanceRef.current = resumeRegular;
              setWaitingHeroUid(bonusUid);
              return;
            }
            timerRef.current = window.setTimeout(() => {
              executeHeroAction(bonusUid, chooseAutoAction(bonusUnit), resumeRegular);
            }, Math.round(210 / speedRef.current));
          } else {
            timerRef.current = window.setTimeout(() => {
              executeEnemyAction(bonusUid, resumeRegular);
            }, Math.round(230 / speedRef.current));
          }
          return;
        }
      }

      const order = orderRef.current;
      if (idx >= order.length) {
        const nextRound = rnd + 1;
        if (config.maxWaves && nextRound > config.maxWaves) {
          finishBattle(config.isRaid ? 'VICTORY' : 'DEFEAT');
          return;
        }
        roundRef.current = nextRound;
        setRoundNum(nextRound);
        apRef.current = Math.min(MAX_TEAM_AP, Math.max(START_TEAM_AP, apRef.current + 2));
        setTeamAp(apRef.current);
        const refreshed = [...unitsRef.current]
          .filter((u) => u.hp > 0)
          .sort((a, b) => getEffectiveUnitSpd(b) - getEffectiveUnitSpd(a))
          .map((u) => u.uid);
        orderRef.current = refreshed;
        stepTurnRef.current(0, nextRound);
        return;
      }

      const uid = order[idx];
      const unit = unitsRef.current.find((u) => u.uid === uid);
      if (!unit || unit.hp <= 0) {
        stepTurnRef.current(idx + 1, rnd);
        return;
      }

      cursorRef.current = idx;
      roundRef.current = rnd;
      setActiveUid(uid);

      const advance = () => stepTurnRef.current(idx + 1, rnd);

      if (unit.side === 'HERO') {
        if (!autoRef.current) {
          manualAdvanceRef.current = advance;
          setWaitingHeroUid(uid);
          return;
        }
        timerRef.current = window.setTimeout(() => {
          executeHeroAction(uid, chooseAutoAction(unit), advance);
        }, Math.round(210 / speedRef.current));
      } else {
        timerRef.current = window.setTimeout(() => {
          executeEnemyAction(uid, advance);
        }, Math.round(230 / speedRef.current));
      }
    },
    [chooseAutoAction, config.isRaid, config.maxWaves, executeEnemyAction, executeHeroAction, finishBattle]
  );

  stepTurnRef.current = stepTurn;
  const buildInitialUnitsRef = useRef(buildInitialUnits);
  const finishBattleRef = useRef(finishBattle);
  buildInitialUnitsRef.current = buildInitialUnits;
  finishBattleRef.current = finishBattle;

  useEffect(() => {
    relicTriggerRef.current = createRelicTriggerState();
    const rawInitial = buildInitialUnitsRef.current();
    const startRelicRes = applyBattleStartRelicEffects(rawInitial);
    const initial = startRelicRes.units;
    startRelicRes.logs.forEach((l) => pushLog(l));
    unitsRef.current = initial;
    setUnits(initial);
    const order = [...initial].sort((a, b) => getEffectiveUnitSpd(b) - getEffectiveUnitSpd(a)).map((u) => u.uid);
    orderRef.current = order;
    pendingBonusTurnUidRef.current = null;
    manualAdvanceRef.current = null;
    outcomeRef.current = 'FIGHTING';
    setOutcome('FIGHTING');
    damageRef.current = 0;
    heroDmgRef.current = {};
    setDamageDealt(0);
    apRef.current = START_TEAM_AP;
    setTeamAp(START_TEAM_AP);
    roundRef.current = 1;
    setRoundNum(1);

    const hasHeroes = initial.some((u) => u.side === 'HERO');
    if (!hasHeroes) {
      finishBattleRef.current('DEFEAT');
      return;
    }

    timerRef.current = window.setTimeout(() => {
      stepTurnRef.current(0, 1);
    }, 380);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (autoBattle && waitingHeroUid && outcome === 'FIGHTING' && !isPaused) {
      const hero = unitsRef.current.find((u) => u.uid === waitingHeroUid);
      if (hero) {
        setWaitingHeroUid(null);
        const advance = manualAdvanceRef.current ?? (() => stepTurnRef.current(cursorRef.current + 1, roundRef.current));
        manualAdvanceRef.current = null;
        executeHeroAction(hero.uid, chooseAutoAction(hero), advance);
      }
    }
  }, [autoBattle, waitingHeroUid, outcome, isPaused, chooseAutoAction, executeHeroAction]);

  const handleManualAction = (act: ActionKind) => {
    if (!waitingHeroUid) return;
    const uid = waitingHeroUid;
    setWaitingHeroUid(null);
    const advance = manualAdvanceRef.current ?? (() => stepTurnRef.current(cursorRef.current + 1, roundRef.current));
    manualAdvanceRef.current = null;
    executeHeroAction(uid, act, advance);
  };

  const heroesList = units.filter((u) => u.side === 'HERO');
  const enemiesList = units.filter((u) => u.side === 'ENEMY');
  const waitingHero = waitingHeroUid ? units.find((u) => u.uid === waitingHeroUid) : null;

  const computeRemainingHpRatio = () => {
    const totalMax = heroesList.reduce((s, h) => s + h.maxHp, 0);
    const totalCur = heroesList.reduce((s, h) => s + h.hp, 0);
    return totalMax > 0 ? Math.max(0.15, totalCur / totalMax) : 1;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 pl-safe pr-safe pt-safe pb-safe">
      <div
        className={`mode-battle-shell relative w-full max-w-6xl 2xl:max-w-[1260px] h-[95dvh] sm:h-[90dvh] max-h-[820px] bg-[#090B10] border-2 border-[#D9B675] shadow-2xl flex flex-col overflow-hidden ${
          arenaShake ? 'animate-arena-shake' : ''
        }`}
      >
        <img
          src={config.backgroundImage}
          alt={config.stageTitle}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-bottom pixelated opacity-70 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090E]/90 via-[#08090E]/35 to-[#08090E]/85 pointer-events-none" />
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

        {/* Top Combat Header */}
        <div className="mode-battle-header relative z-20 px-2.5 sm:px-5 py-1 sm:py-2 bg-[#0E1324]/95 border-b border-[#D9B675]/40 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-3 shrink-0 overflow-hidden">
          <div className="min-w-0 flex-1">
            <div className="text-[9.5px] sm:text-[10px] font-mono text-[#D9B675] uppercase truncate leading-tight">{config.modeTitle}</div>
            <div className="battle-stage-title text-xs sm:text-base font-bold text-white truncate leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
              {config.stageTitle} · WAVE {roundNum}{config.maxWaves ? `/${config.maxWaves}` : ''}
            </div>
          </div>

          <div className="flex flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0">
            {config.isRaid && (
              <div className="px-1.5 sm:px-2 py-0.5 sm:py-1 bg-rose-950/90 border border-rose-500/70 text-[10px] sm:text-xs font-mono font-bold text-rose-200 tabular-nums whitespace-nowrap">
                DMG {damageDealt.toLocaleString()}
              </div>
            )}
            <div className="px-1.5 sm:px-2 py-0.5 sm:py-1 bg-[#141A30] border border-cyan-500/40 text-[10px] sm:text-xs font-mono font-bold text-cyan-300 tabular-nums whitespace-nowrap">
              AP {teamAp}/{MAX_TEAM_AP}
            </div>
            <button
              onClick={() => {
                soundFx.tap();
                setIsPaused((p) => {
                  const nextP = !p;
                  pausedRef.current = nextP;
                  if (!nextP && outcomeRef.current === 'FIGHTING' && !waitingHeroUid) {
                    stepTurnRef.current(cursorRef.current, roundRef.current);
                  }
                  return nextP;
                });
              }}
              className="battle-ctrl-btn min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 bg-[#4C1D95] text-white text-[10.5px] sm:text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
            >
              {isPaused ? <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
              <span>{isPaused ? 'RESUME' : 'PAUSE'}</span>
            </button>
            <button
              onClick={() => {
                soundFx.tap();
                setSpeedMult((s) => (s === 1 ? 2 : 1));
              }}
              className="battle-ctrl-btn min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 bg-[#0284C7] text-white text-[10.5px] sm:text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
            >
              <FastForward className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>{speedMult}x</span>
            </button>
            <button
              onClick={() => {
                soundFx.tap();
                setAutoBattle((v) => !v);
              }}
              className={`battle-ctrl-btn min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 text-[10.5px] sm:text-xs font-bold pixel-btn cursor-pointer ${
                autoBattle ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-[#090B10]'
              }`}
            >
              {autoBattle ? 'AUTO' : 'MANUAL'}
            </button>
            <button
              onClick={() => {
                if (timerRef.current) window.clearTimeout(timerRef.current);
                config.onCancel();
              }}
              className="battle-ctrl-btn min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 bg-rose-800 hover:bg-rose-700 text-white text-[10.5px] sm:text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>ถอยทัพ</span>
            </button>
          </div>
        </div>

        {config.subtitle && (
          <div className="relative z-20 px-3 py-0.5 sm:py-1 bg-[#14182B]/90 border-b border-white/10 text-[10px] sm:text-[11px] font-mono text-amber-200 text-center truncate shrink-0">
            {config.subtitle}
          </div>
        )}

        {/* Combat Floor */}
        <div className="mode-battle-floor relative z-10 flex-1 min-h-0 flex items-end justify-between gap-2 sm:gap-6 px-2.5 sm:px-8 pt-1 sm:pt-2 pb-2 sm:pb-8 lg:pb-12 max-w-5xl mx-auto w-full">
          {beamFx && <ArenaBeamFx key={beamFx.id} direction={beamFx.direction} tone={beamFx.tone} />}
          {arenaAttackFx && (
            <ArenaAttackTravelVfx
              key={arenaAttackFx.id}
              kind={arenaAttackFx.kind}
              palette={arenaAttackFx.palette}
              direction={arenaAttackFx.direction}
            />
          )}
          {/* Left: Player Squad */}
          <div className="w-[47%] flex flex-row items-end justify-evenly gap-1 sm:gap-4">
            {heroesList.map((hero) => {
              const hpPct = Math.max(0, Math.round((hero.hp / hero.maxHp) * 100));
              const isAct = hero.uid === activeUid;
              const uPop = popups.filter((p) => p.uid === hero.uid);
              const uVfx = vfxList.filter((v) => v.uid === hero.uid);
              const visualBuffs = resolveUnitVisualBuffs(hero);
              const buffBursts = extractBuffBurstsFromPopups(uPop, hero.charDef);
              const motion =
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
                  className={`relative flex flex-col items-center ${motion} ${hero.hp <= 0 ? 'opacity-25 grayscale' : ''}`}
                >
                  {uPop.map((p) => (
                    <div
                      key={p.id}
                      className={`animate-float-damage pointer-events-none absolute -top-6 left-1/2 z-30 font-mono font-bold text-xs sm:text-sm whitespace-nowrap drop-shadow-[0_2px_0_#000] ${
                        p.tone === 'heal'
                          ? 'text-emerald-300'
                          : p.tone === 'buff'
                            ? 'text-sky-300'
                            : p.tone === 'crit'
                              ? 'text-amber-300'
                              : 'text-rose-200'
                      }`}
                    >
                      {p.text}
                    </div>
                  ))}
                  {uVfx.map((v) => (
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

                  <div className="battle-hp-unit w-14 sm:w-24 lg:w-28 bg-[#090A0F]/95 border border-black/90 p-0.5 mb-0.5 space-y-0.5 shadow-md">
                    <div className="battle-hp-bar h-1.5 sm:h-2.5 bg-[#2A1920]">
                      <div className="h-full bg-emerald-400 transition-all" style={{ width: `${hpPct}%` }} />
                    </div>
                    {hero.shieldHp > 0 && (
                      <div className="h-0.5 sm:h-1 bg-[#0C1D33]" title={`Shield: ${hero.shieldHp}`}>
                        <div
                          className="h-full bg-sky-400 transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((hero.shieldHp / Math.max(1, hero.maxShieldHp || hero.maxHp * 0.3)) * 100))}%`,
                          }}
                        />
                      </div>
                    )}
                    <div className="h-0.5 sm:h-1 bg-[#12192A]">
                      <div className="h-full bg-sky-400 transition-all" style={{ width: `${hero.energy}%` }} />
                    </div>
                  </div>
                  <div className="battle-enemy-name text-[9px] sm:text-[10px] font-mono text-white truncate max-w-[78px] sm:max-w-[96px] drop-shadow-[0_1px_0_#000] mb-0.5">
                    {hero.name}
                  </div>
                  <div className={`relative flex flex-col items-center ${isAct ? 'drop-shadow-[0_0_16px_rgba(250,204,21,0.9)]' : ''}`}>
                    {isAct && (
                      <div className="text-center text-[8.5px] sm:text-[9px] font-mono font-bold text-amber-300 animate-bounce leading-none mb-0.5">
                        ▼ ACT
                      </div>
                    )}
                    <UnitBuffVfxOverlay
                      activeIds={visualBuffs.activeIds}
                      auraId={visualBuffs.auraId}
                      passiveId={visualBuffs.passiveId}
                      burstEvents={buffBursts}
                      alive={hero.hp > 0}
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
            })}
          </div>

          {/* Right: Enemies / Evolto Boss / Rival Riders */}
          <div className="w-[47%] flex flex-row items-end justify-evenly gap-1 sm:gap-5">
            {enemiesList.map((en) => {
              const hpPct = Math.max(0, Math.round((en.hp / en.maxHp) * 100));
              const isAct = en.uid === activeUid;
              const uPop = popups.filter((p) => p.uid === en.uid);
              const uVfx = vfxList.filter((v) => v.uid === en.uid);
              const enVisualBuffs = resolveUnitVisualBuffs(en);
              const enBuffBursts = extractBuffBurstsFromPopups(uPop, en.charDef);
              const motion =
                en.anim === 'ATTACK' || en.anim === 'SLASH' || en.anim === 'SKILL' || en.anim === 'FINISHER'
                  ? 'animate-enemy-attack z-20'
                  : en.anim === 'DAMAGE'
                    ? 'animate-hit-shake'
                    : '';
              const unitExplosions = battleExplosions.filter((e) => e.uid === en.uid);

              return (
                <div
                  key={en.uid}
                  className={`relative flex flex-col items-center ${motion}`}
                >
                  {uPop.map((p) => (
                    <div
                      key={p.id}
                      className={`animate-float-damage pointer-events-none absolute -top-6 left-1/2 z-30 font-mono font-bold text-xs sm:text-sm whitespace-nowrap drop-shadow-[0_2px_0_#000] ${
                        p.tone === 'crit' ? 'text-amber-300' : 'text-white'
                      }`}
                    >
                      {p.text}
                    </div>
                  ))}
                  {uVfx.map((v) => (
                    <div key={v.id} className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                      <PixelImpactVfx kind={v.kind} />
                    </div>
                  ))}
                  {attackPhaseFx
                    .filter((fx) => fx.unitUid === en.uid)
                    .map((fx) => (
                      <UnitAttackPhaseVfx
                        key={fx.id}
                        kind={fx.kind}
                        palette={fx.palette}
                        mode={fx.mode}
                        flipX={fx.flipX}
                        sizeClassName={en.enemyDef?.isBoss ? 'w-[195%] h-[195%]' : 'w-[185%] h-[185%]'}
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

                  <div className={`flex flex-col items-center ${en.hp <= 0 ? 'opacity-25 grayscale' : ''}`}>
                    <div className={`${en.enemyDef?.isBoss ? 'battle-hp-boss' : 'battle-hp-unit'} w-16 sm:w-28 lg:w-32 bg-[#090A0F]/95 border border-black/90 p-0.5 mb-0.5 shadow-md`}>
                      <div className="battle-hp-bar h-1.5 sm:h-2.5 bg-[#2B1720]">
                        <div className="h-full bg-rose-500 transition-all" style={{ width: `${hpPct}%` }} />
                      </div>
                    </div>
                    <div className="battle-enemy-name text-[9px] sm:text-[10px] font-mono text-rose-200 truncate max-w-[96px] sm:max-w-[124px] drop-shadow-[0_1px_0_#000]">
                      {en.enemyDef?.isBoss ? 'BOSS ' : ''}
                      {en.name}
                    </div>
                    <div className="text-[8.5px] sm:text-[9px] font-mono text-slate-300 tabular-nums drop-shadow-[0_1px_0_#000]">
                      {en.hp.toLocaleString()}/{en.maxHp.toLocaleString()}
                    </div>
                    <div className={`relative flex flex-col items-center ${isAct ? 'drop-shadow-[0_0_16px_rgba(244,63,94,0.9)]' : ''}`}>
                      {isAct && (
                        <div className="text-center text-[8.5px] sm:text-[9px] font-mono font-bold text-rose-300 animate-bounce leading-none mb-0.5">
                          ▼ ACT
                        </div>
                      )}
                      {en.isRivalRider && en.charDef ? (
                        <UnitBuffVfxOverlay
                          activeIds={enVisualBuffs.activeIds}
                          auraId={enVisualBuffs.auraId}
                          passiveId={null}
                          burstEvents={enBuffBursts}
                          alive={en.hp > 0}
                        >
                          <span className="battle-sprite-unit inline-flex">
                            <PixelSprite
                              character={en.charDef}
                              mode="BATTLE"
                              anim={en.anim}
                              size={136}
                              flipX
                              formMode={en.formMode || 'BASE'}
                            />
                          </span>
                        </UnitBuffVfxOverlay>
                      ) : (
                        <UnitBuffVfxOverlay
                          activeIds={enVisualBuffs.activeIds}
                          auraId={null}
                          passiveId={null}
                          burstEvents={enBuffBursts}
                          alive={en.hp > 0}
                          scaleClassName={en.enemyDef?.isBoss ? 'w-[148%] h-[148%]' : 'w-[154%] h-[154%]'}
                        >
                          <span className={en.enemyDef?.isBoss ? 'battle-sprite-boss inline-flex' : 'battle-sprite-unit inline-flex'}>
                            <PixelSprite
                              enemy={en.enemyDef}
                              anim={en.anim}
                              size={en.enemyDef?.isBoss ? 156 : 128}
                            />
                          </span>
                        </UnitBuffVfxOverlay>
                      )}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none h-1.5 sm:h-2 -mt-1.5 rounded-full bg-black/60 blur-[2px] ${
                          en.enemyDef?.isBoss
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

          {/* Manual Tactical Hand (Floating at top of floor to prevent squeezing bottom HUD) */}
          {outcome === 'FIGHTING' && waitingHero && !autoBattle && waitingHero.charDef && (() => {
            const waitingFormDef = getRiderFormDef(waitingHero.charDef.id);
            const isFinal = waitingHero.formMode === 'FINAL' && Boolean(waitingFormDef);
            const waitingSkills = getEffectiveSkills(waitingHero.charDef, isFinal ? 'FINAL' : 'BASE');
            const activeName =
              isFinal && waitingFormDef ? waitingFormDef.enhancedSkillName : waitingSkills.activeSkill.name;
            const ultName =
              isFinal && waitingFormDef ? waitingFormDef.enhancedUltimateName : waitingSkills.ultimateSkill.name;
            const activeApCost = getActiveSkillApCost(waitingSkills.activeSkill);
            const basicApGain = getBasicSkillApGain(waitingSkills.basicSkill);
            const isSilenced = waitingHero.silenceTurns > 0;
            return (
            <div className="battle-tactical-hand absolute top-1 inset-x-2 sm:inset-x-4 z-30 mx-auto max-w-2xl bg-[#0D1120]/95 border border-[#D9B675]/80 p-1.5 sm:p-2 shadow-[0_8px_28px_rgba(0,0,0,0.9)]">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] sm:text-xs mb-1 pb-0.5 sm:pb-1 border-b border-white/10">
                <span className="font-bold text-amber-300">เทิร์นของ {waitingHero.name}</span>
                <span className="font-mono text-cyan-300">AP {teamAp}/{MAX_TEAM_AP} · Energy {waitingHero.energy}/100</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                <button
                  onClick={() => handleManualAction('BASIC')}
                  className="battle-tactical-card p-2 bg-[#161C33] hover:bg-[#1E2642] border border-cyan-500/40 text-left cursor-pointer"
                >
                  <div className="text-[10.5px] sm:text-xs font-bold text-cyan-200 inline-flex items-center gap-1">
                    <Swords className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Basic (+{basicApGain} AP)
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-slate-300 truncate">{waitingSkills.basicSkill.name}</div>
                </button>
                <button
                  disabled={teamAp < activeApCost || waitingHero.skillCooldown > 0 || isSilenced}
                  onClick={() => handleManualAction('ACTIVE')}
                  className="battle-tactical-card p-2 bg-[#161C33] hover:bg-[#1E2642] border border-amber-500/40 text-left cursor-pointer disabled:opacity-40"
                >
                  <div
                    className={`text-[10.5px] sm:text-xs font-bold inline-flex items-center gap-1 ${
                      activeApCost >= 2 ? 'text-amber-300' : 'text-amber-200'
                    }`}
                  >
                    <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Active (-{activeApCost} AP)
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-slate-300 truncate">
                    {isSilenced ? 'Silenced' : waitingHero.skillCooldown > 0 ? `CD ${waitingHero.skillCooldown}T` : activeName}
                  </div>
                </button>
                <button
                  disabled={waitingHero.energy < 100 || isSilenced}
                  onClick={() => handleManualAction('ULTIMATE')}
                  className="battle-tactical-card p-2 bg-[#2B1221] hover:bg-[#3B172C] border border-rose-500/60 text-left cursor-pointer disabled:opacity-40"
                >
                  <div className="text-[10.5px] sm:text-xs font-bold text-rose-200 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />{' '}
                    {(waitingSkills.ultimateSkill.apDelta ?? 0) > 0
                      ? `Ult (+${waitingSkills.ultimateSkill.apDelta} AP)`
                      : 'Ultimate'}
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-slate-300 truncate">{ultName}</div>
                </button>
                <button
                  onClick={() => handleManualAction('GUARD')}
                  className="battle-tactical-card p-2 bg-[#161C33] hover:bg-[#1E2642] border border-emerald-500/40 text-left cursor-pointer"
                >
                  <div className="text-[10.5px] sm:text-xs font-bold text-emerald-200 inline-flex items-center gap-1">
                    <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Guard (+1 AP)
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-slate-300 truncate">Shield +14% · DEF +25%</div>
                </button>
              </div>
            </div>
            );
          })()}
        </div>

        {/* HSR-Style Bottom Party Cards & Buff Strip */}
        {outcome === 'FIGHTING' && heroesList.length > 0 && (
          <div className="battle-party-grid relative z-20 px-2 sm:px-4 pb-1 pt-1 grid grid-cols-3 gap-1.5 sm:gap-2 no-scrollbar shrink-0">
            {heroesList.map((hero) => {
              const hpPct = Math.max(0, Math.round((hero.hp / Math.max(1, hero.maxHp)) * 100));
              const isAct = hero.uid === activeUid;
              const teamAuraIds = computeTeamAuraSummary(heroesList.filter((h) => h.hp > 0)).auraIds;
              const heroBuffs = buildUnitActiveBuffBadges({
                charDef: hero.charDef,
                formMode: hero.formMode,
                atkBuffPct: hero.atkBuffPct,
                atkBuffTurns: hero.atkBuffTurns,
                defBuffPct: hero.defBuffPct,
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
                  className={`battle-party-card bg-[#0E1324]/95 border p-1.5 cursor-pointer transition-colors hover:border-cyan-400/75 ${
                    isAct
                      ? 'border-[#FDE68A] shadow-[0_0_8px_rgba(253,230,138,0.35)]'
                      : 'border-[#2E3859]'
                  } ${hero.hp <= 0 ? 'opacity-45 grayscale' : ''}`}
                >
                  <div className="battle-party-card-header flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] mb-0.5 sm:mb-1">
                    <span className="font-bold text-white truncate uppercase inline-flex items-center gap-1 min-w-0">
                      {hero.charDef && <RoleIcon role={hero.charDef.role} size={13} glow={false} />}
                      <span className="truncate">{hero.name}</span>
                    </span>
                    <span className="font-mono text-[8.5px] sm:text-[9px] text-amber-300 tabular-nums shrink-0">
                      EN {hero.energy}
                    </span>
                  </div>
                  <div className="battle-party-card-hp relative h-2.5 sm:h-3.5 bg-[#080A12] border border-white/15 overflow-hidden mb-0.5 sm:mb-1">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${hpPct}%` }}
                    />
                    {hero.shieldHp > 0 && (
                      <div
                        className="absolute inset-y-0 left-0 bg-sky-400/55 border-r border-sky-200 pointer-events-none transition-all"
                        style={{
                          width: `${Math.min(100, Math.round((hero.shieldHp / Math.max(1, hero.maxHp)) * 100))}%`,
                        }}
                      />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] sm:text-[9px] font-mono tabular-nums font-bold text-white drop-shadow-[0_1px_1px_#000]">
                      {hero.hp}/{hero.maxHp}
                      {hero.shieldHp > 0 ? ` (+${hero.shieldHp})` : ''}
                    </span>
                  </div>
                  <BattleBuffStrip
                    buffs={heroBuffs}
                    maxVisible={5}
                    onInspect={(buffId) => {
                      soundFx.tap();
                      setInspectBuffTarget({ uid: hero.uid, focusBuffId: buffId });
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Combat Feed */}
        <div className="relative z-20 px-3 py-1 sm:py-1.5 bg-[#0C101E]/95 border-t border-white/10 flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] font-mono shrink-0">
          <span className="text-amber-200 truncate">{logs[0]}</span>
          <span className="text-slate-400 shrink-0 tabular-nums">TOTAL DMG: {damageDealt.toLocaleString()}</span>
        </div>

        {/* Level Complete / Battle Results Overlay */}
        {outcome !== 'FIGHTING' && (() => {
          const hpLeftPct = Math.round(computeRemainingHpRatio() * 100);
          const allAlive = heroesList.length > 0 && heroesList.every((h) => h.hp > 0);
          const stars =
            outcome === 'VICTORY'
              ? allAlive && (roundNum <= 6 || hpLeftPct >= 55)
                ? 3
                : allAlive || hpLeftPct >= 50
                  ? 2
                  : 1
              : 0;
          const topDmg = Math.max(0, ...heroesList.map((h) => heroDmgRef.current[h.uid] || 0));
          let mvpTaken = false;

          return (
            <div className="absolute inset-0 z-30 bg-[#05070E]/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5">
              <div className="w-full max-w-lg max-h-[94dvh] bg-[#101424] border-2 border-[#D9B675] shadow-[0_24px_60px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden">
                <div
                  className={`compact-modal-header px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0 ${
                    outcome === 'VICTORY'
                      ? 'bg-gradient-to-r from-[#2A1D0B] via-[#1B172E] to-[#121933]'
                      : 'bg-gradient-to-r from-[#2D0E16] via-[#1C1224] to-[#111526]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 border-2 flex items-center justify-center ${
                        outcome === 'VICTORY'
                          ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                          : 'bg-rose-500/15 border-rose-400 text-rose-300'
                      }`}
                    >
                      {outcome === 'VICTORY' ? <Trophy className="w-4 h-4 sm:w-5 sm:h-5" /> : <Skull className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-[#D9B675] uppercase truncate">
                        {config.modeTitle}
                      </div>
                      <h3
                        className={`text-base sm:text-xl font-bold leading-tight ${
                          outcome === 'VICTORY' ? 'text-amber-300' : 'text-rose-400'
                        }`}
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {outcome === 'VICTORY' ? 'LEVEL COMPLETE' : config.isRaid ? 'RAID FINISHED' : 'DEFEAT'}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-slate-300 truncate">{config.stageTitle}</p>
                    </div>
                  </div>

                  {outcome === 'VICTORY' && (
                    <div className="flex items-center gap-1 shrink-0 bg-[#090C16]/85 border border-white/10 px-2.5 py-1.5">
                      {[1, 2, 3].map((i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700 fill-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="compact-modal-body flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5 sm:space-y-3">
                  <div className="grid grid-cols-3 gap-2 bg-[#0B0E1A] border border-white/10 p-2 text-center text-xs font-mono">
                    <div>
                      <div className="text-[10px] text-slate-400">DAMAGE</div>
                      <div className="text-amber-300 font-bold tabular-nums mt-0.5">
                        {damageDealt.toLocaleString()}
                      </div>
                    </div>
                    <div className="border-x border-white/10">
                      <div className="text-[10px] text-slate-400">WAVES</div>
                      <div className="text-sky-300 font-bold tabular-nums mt-0.5">{roundNum}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">SQUAD HP</div>
                      <div className="text-emerald-300 font-bold tabular-nums mt-0.5">{hpLeftPct}%</div>
                    </div>
                  </div>

                  <div className="results-squad-grid grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {heroesList.map((hero) => {
                      const dmg = heroDmgRef.current[hero.uid] || 0;
                      const isMvp = outcome === 'VICTORY' && topDmg > 0 && dmg === topDmg && !mvpTaken;
                      if (isMvp) mvpTaken = true;
                      const hpPct = hero.maxHp > 0 ? Math.max(0, Math.round((hero.hp / hero.maxHp) * 100)) : 0;

                      return (
                        <div
                          key={hero.uid}
                          className={`results-squad-card p-2 border flex sm:flex-col items-center gap-2 ${
                            isMvp ? 'bg-[#181B33] border-amber-400/80' : 'bg-[#12172A] border-white/10'
                          } ${hero.hp <= 0 ? 'opacity-60' : ''}`}
                        >
                          <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 bg-[#090C16] border border-white/10 flex items-center justify-center">
                            <PixelSprite
                              character={hero.charDef}
                              mode="BATTLE"
                              anim={outcome === 'VICTORY' && hero.hp > 0 ? 'VICTORY' : 'IDLE'}
                              size={36}
                              formMode={hero.formMode || 'BASE'}
                              customImageUrl={hero.customImageUrl}
                            />
                          </div>
                          <div className="min-w-0 flex-1 sm:w-full">
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                              <span className="font-bold text-white truncate">{hero.name}</span>
                              {isMvp && (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold text-amber-300 shrink-0">
                                  <Crown className="w-2.5 h-2.5" /> MVP
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums mt-0.5">
                              <span>HP {hpPct}%</span>
                              <span className="text-amber-200">{dmg.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="compact-modal-footer px-4 py-3 bg-[#0C101E] border-t border-white/10 shrink-0">
                  <button
                    onClick={() => {
                      soundFx.tap();
                      config.onFinish({
                        outcome,
                        damageDealt,
                        remainingHpRatio: computeRemainingHpRatio(),
                        turnsUsed: roundNum,
                      });
                    }}
                    className="compact-modal-btn w-full min-h-[44px] bg-gradient-to-r from-[#D9B675] to-[#F3CF86] hover:brightness-105 text-[#090B14] font-bold text-xs sm:text-sm pixel-btn cursor-pointer whitespace-nowrap"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {outcome === 'VICTORY' || config.isRaid ? 'รับรางวัล & ดำเนินการต่อ →' : 'กลับหน้าโหมด'}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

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
          defDebuffPercent: inspectedUnit.defDebuffPct,
          defDebuffTurns: inspectedUnit.defDebuffTurns,
          focusBuffId: inspectBuffTarget.focusBuffId,
          buffs: buildUnitActiveBuffBadges({
            charDef: inspectedUnit.charDef,
            formMode: inspectedUnit.formMode,
            atkBuffPct: inspectedUnit.atkBuffPct,
            atkBuffTurns: inspectedUnit.atkBuffTurns,
            defBuffPct: inspectedUnit.defBuffPct,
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
    </div>
  );
};

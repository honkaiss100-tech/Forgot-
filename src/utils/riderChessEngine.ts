import {
  CHESS_ALL_ITEMS_MAP,
  CHESS_AUGMENTS,
  CHESS_COMPLETED_ITEMS,
  CHESS_COMPONENTS,
  CHESS_POOL_SIZE,
  CHESS_SHOP_ODDS,
  CHESS_TRAITS,
  CHESS_UNITS,
  CHESS_UNIT_MAP,
  ChessAugmentDef,
  ChessComponentId,
  ChessCost,
  ChessTraitId,
  ChessUnitDef,
  RivalTemplate,
  combineChessComponents,
} from '../data/riderChessData';
import { AnimState, EnemyDefinition } from '../types/game';
import { OooVfxKind, resolveOooOnHitVfxKind } from '../components/OooImpactVfx';

export const CHESS_ROWS = 6; // 0..2 = Enemy half, 3..5 = Player half
export const CHESS_COLS = 7;
export const CHESS_BENCH_SIZE = 9;

export interface ChessOwnedUnit {
  uid: string;
  charId: string;
  star: 1 | 2 | 3;
  items: string[]; // max 3 item IDs (components or completed)
  location: 'BENCH' | 'BOARD';
  benchIndex?: number; // 0..8
  row?: number; // 3..5
  col?: number; // 0..6
}

export interface ChessShopSlot {
  slotIndex: number;
  charId: string | null;
  purchased: boolean;
}

export interface ChessActiveTrait {
  traitId: ChessTraitId;
  count: number;
  activeTierIndex: number; // -1 = inactive, 0+ = active tier index
  nextCount: number | null;
  activeSummary: string | null;
}

export interface ChessCombatUnit {
  uid: string;
  side: 'PLAYER' | 'ENEMY';
  charId?: string;
  enemyDef?: EnemyDefinition;
  name: string;
  star: 1 | 2 | 3;
  cost: ChessCost;
  traits: ChessTraitId[];
  items: string[];
  row: number;
  col: number;
  maxHp: number;
  hp: number;
  shield: number;
  atk: number;
  def: number;
  attackSpeed: number;
  apPct: number;
  critPct: number;
  critDmgPct: number;
  omnivampPct: number;
  dmgReductionPct: number;
  range: number;
  mana: number;
  maxMana: number;
  attackCooldown: number;
  moveCooldown: number;
  hitCounter: number;
  sharpshooterStacks: number;
  hasRevived: boolean;
  canRevive: boolean;
  reiwaBonusPct: number;
  reiwaTrueDmg: boolean;
  sharpshooterGainPct: number;
  sharpshooterMaxStacks: number;
  anim: AnimState;
  animTimer: number;
  facingLeft: boolean;
  damageDealt: number;
  healingDone: number;
}

export interface ChessCombatPopup {
  id: string;
  row: number;
  col: number;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'shield' | 'skill';
  ttl: number;
}

export interface ChessCombatVfx {
  id: string;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  color: string;
  kind: 'SLASH' | 'BEAM' | 'SKILL_BURST' | 'HEAL';
  customVfxKind?: OooVfxKind;
  ttl: number;
}

export interface ChessCombatCastEvent {
  uid: string;
  charId?: string;
  star: number;
  side: 'PLAYER' | 'ENEMY';
  abilityName: string;
}

export interface ChessCombatState {
  units: ChessCombatUnit[];
  popups: ChessCombatPopup[];
  vfx: ChessCombatVfx[];
  elapsedMs: number;
  overtime: boolean;
  finished: boolean;
  winner: 'PLAYER' | 'ENEMY' | 'DRAW' | null;
  playerSurvivors: number;
  enemySurvivors: number;
  logs: string[];
  castEvents?: ChessCombatCastEvent[];
  attackHits?: number;
}

export interface ChessRivalState {
  id: string;
  template: RivalTemplate;
  hp: number;
  eliminated: boolean;
  eliminatedRound?: number;
  level: number;
}

// Odd-r hex offset distance
export function hexDistance(r1: number, c1: number, r2: number, c2: number): number {
  const x1 = c1 - Math.floor((r1 - (r1 & 1)) / 2);
  const z1 = r1;
  const y1 = -x1 - z1;

  const x2 = c2 - Math.floor((r2 - (r2 & 1)) / 2);
  const z2 = r2;
  const y2 = -x2 - z2;

  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
}

export function getUnitTraitsWithItems(unit: { charId: string; items: string[] }): ChessTraitId[] {
  const def = CHESS_UNIT_MAP[unit.charId];
  const base = def ? [...def.traits] : [];
  for (const itemId of unit.items) {
    const item = CHESS_ALL_ITEMS_MAP[itemId];
    if (item?.grantTrait && !base.includes(item.grantTrait)) {
      base.push(item.grantTrait);
    }
  }
  return base;
}

export function computeActiveTraits(boardUnits: Array<{ charId: string; items: string[] }>): ChessActiveTrait[] {
  const uniqueUnitsByChar = new Map<string, Set<ChessTraitId>>();
  for (const u of boardUnits) {
    const traits = getUnitTraitsWithItems(u);
    const existing = uniqueUnitsByChar.get(u.charId) || new Set<ChessTraitId>();
    traits.forEach((t) => existing.add(t));
    uniqueUnitsByChar.set(u.charId, existing);
  }

  const counts = new Map<ChessTraitId, number>();
  uniqueUnitsByChar.forEach((traitSet) => {
    traitSet.forEach((t) => {
      counts.set(t, (counts.get(t) || 0) + 1);
    });
  });

  const list: ChessActiveTrait[] = [];
  counts.forEach((count, traitId) => {
    const def = CHESS_TRAITS[traitId];
    let activeTierIndex = -1;
    for (let i = 0; i < def.tiers.length; i++) {
      if (count >= def.tiers[i].count) activeTierIndex = i;
    }
    const nextTier = def.tiers[activeTierIndex + 1];
    list.push({
      traitId,
      count,
      activeTierIndex,
      nextCount: nextTier ? nextTier.count : def.tiers[def.tiers.length - 1]?.count ?? null,
      activeSummary: activeTierIndex >= 0 ? def.tiers[activeTierIndex].summary : null,
    });
  });

  list.sort((a, b) => {
    const aActive = a.activeTierIndex >= 0 ? 1 : 0;
    const bActive = b.activeTierIndex >= 0 ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    if (a.activeTierIndex !== b.activeTierIndex) return b.activeTierIndex - a.activeTierIndex;
    return b.count - a.count;
  });

  return list;
}

export function getUnitSellValue(charId: string, star: 1 | 2 | 3): number {
  const cost = CHESS_UNIT_MAP[charId]?.cost ?? 1;
  if (star === 1) return cost;
  if (star === 2) return cost === 1 ? 3 : cost * 3 - 1;
  return cost === 1 ? 9 : cost * 9 - 2;
}

export function createInitialPool(): Record<string, number> {
  const pool: Record<string, number> = {};
  for (const unit of CHESS_UNITS) {
    pool[unit.charId] = CHESS_POOL_SIZE[unit.cost];
  }
  return pool;
}

export function rollChessShop(level: number, pool: Record<string, number>): ChessShopSlot[] {
  const clampedLv = Math.max(3, Math.min(9, level));
  const odds = CHESS_SHOP_ODDS[clampedLv];
  const slots: ChessShopSlot[] = [];

  for (let i = 0; i < 5; i++) {
    const roll = Math.random() * 100;
    let acc = 0;
    let pickedCost: ChessCost = 1;
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      acc += odds[cIdx];
      if (roll <= acc) {
        pickedCost = (cIdx + 1) as ChessCost;
        break;
      }
    }

    let candidates = CHESS_UNITS.filter((u) => u.cost === pickedCost && (pool[u.charId] || 0) > 0);
    if (candidates.length === 0) {
      candidates = CHESS_UNITS.filter((u) => (pool[u.charId] || 0) > 0);
    }
    const chosen = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : null;
    slots.push({
      slotIndex: i,
      charId: chosen ? chosen.charId : null,
      purchased: false,
    });
  }

  return slots;
}

export function computeTeamCap(
  level: number,
  ownedUnits: ChessOwnedUnit[],
  itemBench: string[],
  augments: ChessAugmentDef[]
): number {
  let cap = level;
  for (const aug of augments) {
    if (aug.effect.teamCapBonus) cap += aug.effect.teamCapBonus;
  }
  // Sovereign Belt grants +1 max team size whether equipped or in the Gear Vault
  for (const itemId of itemBench) {
    const item = CHESS_ALL_ITEMS_MAP[itemId];
    if (item?.grantTeamCap) cap += item.grantTeamCap;
  }
  for (const u of ownedUnits) {
    for (const itemId of u.items) {
      const item = CHESS_ALL_ITEMS_MAP[itemId];
      if (item?.grantTeamCap) cap += item.grantTeamCap;
    }
  }
  return Math.min(11, cap);
}

export function equipItemToOwnedUnit(
  unit: ChessOwnedUnit,
  newItemId: string
): { updatedUnit: ChessOwnedUnit; equipped: boolean; craftedItem: string | null } {
  const newItemDef = CHESS_ALL_ITEMS_MAP[newItemId];
  if (!newItemDef) return { updatedUnit: unit, equipped: false, craftedItem: null };

  // Check if unit holds a component that can combine with newItemId
  if (newItemDef.isComponent) {
    const compIdx = unit.items.findIndex((id) => CHESS_ALL_ITEMS_MAP[id]?.isComponent);
    if (compIdx >= 0) {
      const existingComp = unit.items[compIdx] as ChessComponentId;
      const combined = combineChessComponents(existingComp, newItemId as ChessComponentId);
      if (combined) {
        const nextItems = [...unit.items];
        nextItems.splice(compIdx, 1, combined.id);
        return {
          updatedUnit: { ...unit, items: nextItems },
          equipped: true,
          craftedItem: combined.id,
        };
      }
    }
  }

  if (unit.items.length >= 3) {
    return { updatedUnit: unit, equipped: false, craftedItem: null };
  }

  return {
    updatedUnit: { ...unit, items: [...unit.items, newItemId] },
    equipped: true,
    craftedItem: null,
  };
}

export function tryMergeOwnedUnits(
  units: ChessOwnedUnit[],
  extraItemBench: string[]
): {
  units: ChessOwnedUnit[];
  itemBench: string[];
  mergedEvents: Array<{ charId: string; newStar: 2 | 3 }>;
} {
  let currentUnits = [...units];
  const nextItemBench = [...extraItemBench];
  const mergedEvents: Array<{ charId: string; newStar: 2 | 3 }> = [];

  let changed = true;
  while (changed) {
    changed = false;
    for (const star of [1, 2] as const) {
      const groups = new Map<string, ChessOwnedUnit[]>();
      for (const u of currentUnits) {
        if (u.star === star) {
          const arr = groups.get(u.charId) || [];
          arr.push(u);
          groups.set(u.charId, arr);
        }
      }

      for (const [charId, group] of groups.entries()) {
        if (group.length >= 3) {
          // Prefer keeping a unit already on BOARD
          const sorted = [...group].sort((a, b) => (a.location === 'BOARD' ? -1 : b.location === 'BOARD' ? 1 : 0));
          const [primary, sac1, sac2] = sorted;
          const allItems = [...primary.items, ...sac1.items, ...sac2.items];
          let mergedUnit: ChessOwnedUnit = {
            ...primary,
            star: (star + 1) as 2 | 3,
            items: [],
          };
          for (const itemId of allItems) {
            const res = equipItemToOwnedUnit(mergedUnit, itemId);
            if (res.equipped) {
              mergedUnit = res.updatedUnit;
            } else {
              nextItemBench.push(itemId);
            }
          }

          const sacIds = new Set([sac1.uid, sac2.uid]);
          currentUnits = currentUnits
            .filter((u) => !sacIds.has(u.uid))
            .map((u) => (u.uid === primary.uid ? mergedUnit : u));

          mergedEvents.push({ charId, newStar: (star + 1) as 2 | 3 });
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
  }

  return { units: currentUnits, itemBench: nextItemBench, mergedEvents };
}

export function buildCombatUnitFromDef(params: {
  uid: string;
  side: 'PLAYER' | 'ENEMY';
  def: ChessUnitDef;
  star: 1 | 2 | 3;
  items: string[];
  row: number;
  col: number;
  activeTraits: ChessActiveTrait[];
  augments: ChessAugmentDef[];
}): ChessCombatUnit {
  const { uid, side, def, star, items, row, col, activeTraits, augments } = params;
  const hpMult = star === 1 ? 1 : star === 2 ? 1.8 : 3.2;
  const atkMult = star === 1 ? 1 : star === 2 ? 1.65 : 2.8;

  let maxHp = Math.round(def.baseHp * hpMult);
  let atk = Math.round(def.baseAtk * atkMult);
  let baseDef = def.baseDef + (star - 1) * 12;
  let asBonusPct = 0;
  let apPct = star === 3 ? 35 : star === 2 ? 15 : 0;
  let critPct = 15;
  let critDmgPct = 150;
  let omnivampPct = 0;
  let dmgReductionPct = 0;
  let startMana = def.startMana;
  let shield = 0;
  let canRevive = false;
  let reiwaBonusPct = 0;
  let reiwaTrueDmg = false;
  let sharpshooterGainPct = 0;
  let sharpshooterMaxStacks = 0;

  const traits = getUnitTraitsWithItems({ charId: def.charId, items });

  // Apply Item Bonuses
  for (const itemId of items) {
    const item = CHESS_ALL_ITEMS_MAP[itemId];
    if (!item) continue;
    if (item.bonuses.hp) maxHp += item.bonuses.hp;
    if (item.bonuses.atk) atk += item.bonuses.atk;
    if (item.bonuses.def) baseDef += item.bonuses.def;
    if (item.bonuses.asPct) asBonusPct += item.bonuses.asPct;
    if (item.bonuses.apPct) apPct += item.bonuses.apPct;
    if (item.bonuses.critPct) critPct += item.bonuses.critPct;
    if (item.bonuses.omnivampPct) omnivampPct += item.bonuses.omnivampPct;
    if (item.bonuses.startMana) startMana += item.bonuses.startMana;
    if (item.bonuses.startShield) shield += item.bonuses.startShield;
    if (item.bonuses.reviveOnce) canRevive = true;
  }

  // Apply Augments
  for (const aug of augments) {
    if (aug.effect.hpAdd) maxHp += aug.effect.hpAdd;
    if (aug.effect.atkPct) atk = Math.round(atk * (1 + aug.effect.atkPct / 100));
    if (aug.effect.asPct) asBonusPct += aug.effect.asPct;
    if (aug.effect.apPct) apPct += aug.effect.apPct;
    if (aug.effect.critPct) critPct += aug.effect.critPct;
    if (aug.effect.omnivampPct) omnivampPct += aug.effect.omnivampPct;
  }

  // Apply Trait Synergies
  const tierOf = (t: ChessTraitId) => activeTraits.find((x) => x.traitId === t)?.activeTierIndex ?? -1;

  const phase1Tier = tierOf('PHASE_1');
  if (phase1Tier >= 0 && traits.includes('PHASE_1')) {
    const shieldPct = [0.18, 0.34, 0.58][phase1Tier];
    const atkPct = [0.15, 0.32, 0.55][phase1Tier];
    shield += Math.round(maxHp * shieldPct);
    atk = Math.round(atk * (1 + atkPct));
  }

  const neoTier = tierOf('NEO_HEISEI');
  if (neoTier >= 0 && traits.includes('NEO_HEISEI')) {
    asBonusPct += [18, 38, 72][neoTier];
    startMana += [15, 30, 50][neoTier];
  }

  const reiwaTier = tierOf('REIWA');
  if (reiwaTier >= 0 && traits.includes('REIWA')) {
    reiwaBonusPct = [25, 55, 95][reiwaTier];
    reiwaTrueDmg = reiwaTier === 2;
    critPct += [10, 22, 38][reiwaTier];
  }

  const mythTier = tierOf('MYTH');
  if (mythTier >= 0) {
    omnivampPct += [10, 18, 30][mythTier];
    if (traits.includes('MYTH')) {
      apPct += [25, 50, 95][mythTier];
    }
  }

  const vanguardTier = tierOf('VANGUARD');
  if (vanguardTier >= 0 && traits.includes('VANGUARD')) {
    baseDef += [28, 62, 110][vanguardTier];
    dmgReductionPct += [10, 20, 32][vanguardTier];
  }

  const bruiserTier = tierOf('BRUISER');
  if (bruiserTier >= 0) {
    atk = Math.round(atk * (1 + [0.12, 0.24, 0.42][bruiserTier]));
    if (traits.includes('BRUISER')) {
      maxHp += [260, 620, 1150][bruiserTier];
    }
  }

  const assassinTier = tierOf('ASSASSIN');
  if (assassinTier >= 0 && traits.includes('ASSASSIN')) {
    critPct += [22, 48][assassinTier];
    critDmgPct += [35, 80][assassinTier];
  }

  const sharpTier = tierOf('SHARPSHOOTER');
  if (sharpTier >= 0 && traits.includes('SHARPSHOOTER')) {
    sharpshooterGainPct = [8, 18][sharpTier];
    sharpshooterMaxStacks = [6, 8][sharpTier];
  }

  const arcTier = tierOf('ARCANIST');
  if (arcTier >= 0) {
    apPct += [20, 42, 75][arcTier];
    if (traits.includes('ARCANIST')) {
      apPct += [15, 33, 55][arcTier];
    }
  }

  const attackSpeed = Number((def.attackSpeed * (1 + asBonusPct / 100)).toFixed(2));

  return {
    uid,
    side,
    charId: def.charId,
    name: def.name,
    star,
    cost: def.cost,
    traits,
    items,
    row,
    col,
    maxHp,
    hp: maxHp,
    shield,
    atk,
    def: baseDef,
    attackSpeed,
    apPct,
    critPct: Math.min(95, critPct),
    critDmgPct,
    omnivampPct,
    dmgReductionPct: Math.min(60, dmgReductionPct),
    range: def.range,
    mana: Math.min(def.maxMana, startMana),
    maxMana: def.maxMana,
    attackCooldown: 0.35 + Math.random() * 0.25,
    moveCooldown: 0.25,
    hitCounter: 0,
    sharpshooterStacks: 0,
    hasRevived: false,
    canRevive,
    reiwaBonusPct,
    reiwaTrueDmg,
    sharpshooterGainPct,
    sharpshooterMaxStacks,
    anim: 'IDLE',
    animTimer: 0,
    facingLeft: side === 'ENEMY',
    damageDealt: 0,
    healingDone: 0,
  };
}

export function generateRivalEnemyUnits(
  rival: RivalTemplate,
  stageNum: number,
  roundNum: number
): Array<{ def: ChessUnitDef; star: 1 | 2 | 3; items: string[]; row: number; col: number }> {
  const unitCount = Math.min(8, stageNum + 1 + (roundNum >= 3 ? 1 : 0));
  const star2Chance = Math.min(0.85, Math.max(0, (stageNum - 2) * 0.25 + roundNum * 0.08));
  const star3Chance = stageNum >= 5 ? 0.22 : stageNum === 4 && roundNum >= 3 ? 0.1 : 0;

  const frontSlots = [
    [2, 1],
    [2, 3],
    [2, 5],
    [2, 2],
    [2, 4],
    [1, 2],
    [1, 4],
  ];
  const backSlots = [
    [0, 1],
    [0, 5],
    [0, 3],
    [0, 2],
    [0, 4],
    [1, 0],
    [1, 6],
  ];

  const picked: Array<{ def: ChessUnitDef; star: 1 | 2 | 3; items: string[]; row: number; col: number }> = [];
  let fIdx = 0;
  let bIdx = 0;

  const maxCostAllowed: ChessCost = stageNum <= 2 ? 3 : stageNum === 3 ? 4 : 5;
  const eligible = rival.rosterPool
    .map((id) => CHESS_UNIT_MAP[id])
    .filter((u): u is ChessUnitDef => Boolean(u && u.cost <= maxCostAllowed));

  for (let i = 0; i < unitCount; i++) {
    const def = eligible[i % eligible.length] || CHESS_UNITS[i % CHESS_UNITS.length];
    const r = Math.random();
    const star: 1 | 2 | 3 = r < star3Chance ? 3 : r < star3Chance + star2Chance ? 2 : 1;

    const isFront = def.range === 1;
    const pos = isFront
      ? frontSlots[fIdx++ % frontSlots.length]
      : backSlots[bIdx++ % backSlots.length];

    const items: string[] = [];
    if (stageNum >= 3 && i < Math.min(3, stageNum - 1)) {
      const randomCompleted =
        CHESS_COMPLETED_ITEMS[Math.floor(Math.random() * CHESS_COMPLETED_ITEMS.length)];
      items.push(randomCompleted.id);
    } else if (stageNum === 2 && i === 0) {
      const comp = CHESS_COMPONENTS[Math.floor(Math.random() * 5)];
      items.push(comp.id);
    }

    picked.push({
      def,
      star,
      items,
      row: pos[0],
      col: pos[1],
    });
  }

  return picked;
}

export function initChessCombat(params: {
  playerBoardUnits: ChessOwnedUnit[];
  playerTraits: ChessActiveTrait[];
  playerAugments: ChessAugmentDef[];
  creepEnemies?: Array<{ enemyDef: EnemyDefinition; row: number; col: number; star: 1 | 2 | 3 }>;
  rival?: { template: RivalTemplate; stageNum: number; roundNum: number };
}): ChessCombatState {
  const combatUnits: ChessCombatUnit[] = [];

  for (const owned of params.playerBoardUnits) {
    const def = CHESS_UNIT_MAP[owned.charId];
    if (!def) continue;
    const unit = buildCombatUnitFromDef({
      uid: owned.uid,
      side: 'PLAYER',
      def,
      star: owned.star,
      items: owned.items,
      row: owned.row ?? 3,
      col: owned.col ?? 3,
      activeTraits: params.playerTraits,
      augments: params.playerAugments,
    });
    combatUnits.push(unit);
  }

  if (params.creepEnemies) {
    params.creepEnemies.forEach((c, idx) => {
      combatUnits.push({
        uid: `creep-${idx}-${c.enemyDef.id}`,
        side: 'ENEMY',
        enemyDef: c.enemyDef,
        name: c.enemyDef.name,
        star: c.star,
        cost: c.enemyDef.isBoss ? 5 : 2,
        traits: [],
        items: [],
        row: c.row,
        col: c.col,
        maxHp: c.enemyDef.hp,
        hp: c.enemyDef.hp,
        shield: 0,
        atk: c.enemyDef.atk,
        def: c.enemyDef.def,
        attackSpeed: Math.max(0.65, c.enemyDef.spd / 120),
        apPct: 0,
        critPct: 12,
        critDmgPct: 145,
        omnivampPct: 0,
        dmgReductionPct: 0,
        range: 1,
        mana: 20,
        maxMana: 80,
        attackCooldown: 0.45 + Math.random() * 0.3,
        moveCooldown: 0.25,
        hitCounter: 0,
        sharpshooterStacks: 0,
        hasRevived: false,
        canRevive: false,
        reiwaBonusPct: 0,
        reiwaTrueDmg: false,
        sharpshooterGainPct: 0,
        sharpshooterMaxStacks: 0,
        anim: 'IDLE',
        animTimer: 0,
        facingLeft: true,
        damageDealt: 0,
        healingDone: 0,
      });
    });
  } else if (params.rival) {
    const enemyDefs = generateRivalEnemyUnits(
      params.rival.template,
      params.rival.stageNum,
      params.rival.roundNum
    );
    const enemyTraits = computeActiveTraits(
      enemyDefs.map((e) => ({ charId: e.def.charId, items: e.items }))
    );
    enemyDefs.forEach((e, idx) => {
      combatUnits.push(
        buildCombatUnitFromDef({
          uid: `enemy-${idx}-${e.def.charId}`,
          side: 'ENEMY',
          def: e.def,
          star: e.star,
          items: e.items,
          row: e.row,
          col: e.col,
          activeTraits: enemyTraits,
          augments: [],
        })
      );
    });
  }

  // Assassin Leap at Combat Start
  const occupied = new Set(combatUnits.map((u) => `${u.row},${u.col}`));
  for (const unit of combatUnits) {
    if (!unit.traits.includes('ASSASSIN')) continue;
    const targetBackRow = unit.side === 'PLAYER' ? 0 : 5;
    const candidateCols = [unit.col, unit.col - 1, unit.col + 1, 3, 2, 4, 1, 5, 0, 6];
    for (const c of candidateCols) {
      if (c >= 0 && c < CHESS_COLS && !occupied.has(`${targetBackRow},${c}`)) {
        occupied.delete(`${unit.row},${unit.col}`);
        unit.row = targetBackRow;
        unit.col = c;
        occupied.add(`${unit.row},${unit.col}`);
        unit.anim = 'DASH';
        unit.animTimer = 0.45;
        break;
      }
    }
  }

  return {
    units: combatUnits,
    popups: [],
    vfx: [],
    elapsedMs: 0,
    overtime: false,
    finished: false,
    winner: null,
    playerSurvivors: combatUnits.filter((u) => u.side === 'PLAYER').length,
    enemySurvivors: combatUnits.filter((u) => u.side === 'ENEMY').length,
    logs: ['เริ่มการต่อสู้ Rider Chess!'],
    castEvents: [],
    attackHits: 0,
  };
}

function applyDamageToUnit(
  attacker: ChessCombatUnit,
  defender: ChessCombatUnit,
  rawDamage: number,
  isAbility: boolean,
  isTrueDmg: boolean,
  state: ChessCombatState
) {
  if (defender.hp <= 0) return;

  const isCrit = Math.random() * 100 < attacker.critPct;
  const critMult = isCrit ? attacker.critDmgPct / 100 : 1;
  const defMitigation = isTrueDmg ? 1 : 100 / (100 + Math.max(0, defender.def));
  const redMult = 1 - defender.dmgReductionPct / 100;
  const overtimeMult = state.overtime ? 1.75 : 1;

  let finalDmg = Math.max(12, Math.round(rawDamage * critMult * defMitigation * redMult * overtimeMult));

  if (defender.shield > 0) {
    const absorbed = Math.min(defender.shield, finalDmg);
    defender.shield -= absorbed;
    finalDmg -= absorbed;
  }

  defender.hp = Math.max(0, defender.hp - finalDmg);
  attacker.damageDealt += finalDmg;

  // Omnivamp
  if (attacker.omnivampPct > 0 && finalDmg > 0) {
    const heal = Math.max(4, Math.round((finalDmg * attacker.omnivampPct) / 100));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    attacker.healingDone += heal;
  }

  // Mana gain on taking damage
  defender.mana = Math.min(defender.maxMana, defender.mana + 7);
  defender.anim = 'DAMAGE';
  defender.animTimer = 0.25;

  // Guardian Rideblade Revive
  if (defender.hp <= 0 && defender.canRevive && !defender.hasRevived) {
    defender.hasRevived = true;
    defender.hp = Math.round(defender.maxHp * 0.45);
    defender.mana = Math.min(defender.maxMana, defender.mana + 35);
    state.popups.push({
      id: `pop-${Date.now()}-${Math.random()}`,
      row: defender.row,
      col: defender.col,
      text: 'REVIVE!',
      tone: 'shield',
      ttl: 0.9,
    });
  }

  state.popups.push({
    id: `pop-${Date.now()}-${Math.random()}`,
    row: defender.row,
    col: defender.col,
    text: isCrit ? `${finalDmg}!` : `${finalDmg}`,
    tone: isAbility ? 'skill' : isCrit ? 'crit' : 'damage',
    ttl: 0.75,
  });
}

export function stepChessCombat(prev: ChessCombatState, dtMs: number): ChessCombatState {
  if (prev.finished) return prev;

  const dt = dtMs / 1000;
  const units = prev.units.map((u) => ({ ...u }));
  const popups = prev.popups
    .map((p) => ({ ...p, ttl: p.ttl - dt }))
    .filter((p) => p.ttl > 0);
  const vfx = prev.vfx
    .map((v) => ({ ...v, ttl: v.ttl - dt }))
    .filter((v) => v.ttl > 0);
  const logs = [...prev.logs];
  const nextElapsed = prev.elapsedMs + dtMs;
  const overtime = nextElapsed >= 22000;

  const state: ChessCombatState = {
    units,
    popups,
    vfx,
    elapsedMs: nextElapsed,
    overtime,
    finished: false,
    winner: null,
    playerSurvivors: 0,
    enemySurvivors: 0,
    logs,
    castEvents: [],
    attackHits: 0,
  };

  const occupied = new Set<string>();
  for (const u of units) {
    if (u.hp > 0) occupied.add(`${u.row},${u.col}`);
  }

  for (const unit of units) {
    if (unit.hp <= 0) continue;

    if (unit.animTimer > 0) {
      unit.animTimer = Math.max(0, unit.animTimer - dt);
      if (unit.animTimer === 0) unit.anim = 'IDLE';
    }

    const enemies = units.filter((e) => e.side !== unit.side && e.hp > 0);
    if (enemies.length === 0) continue;

    // Pick closest enemy
    let target = enemies[0];
    let minDist = hexDistance(unit.row, unit.col, target.row, target.col);
    for (let i = 1; i < enemies.length; i++) {
      const d = hexDistance(unit.row, unit.col, enemies[i].row, enemies[i].col);
      if (d < minDist) {
        minDist = d;
        target = enemies[i];
      }
    }

    unit.facingLeft = target.col < unit.col || (target.col === unit.col && unit.side === 'ENEMY');

    // Cast Ability if Mana Full
    if (unit.mana >= unit.maxMana) {
      unit.mana = 0;
      const def = unit.charId ? CHESS_UNIT_MAP[unit.charId] : null;
      const apMult = 1 + unit.apPct / 100;
      const baseAbilityDmg = unit.atk * (def?.abilityScale ?? unit.enemyDef?.skillMultiplier ?? 1.8) * apMult;

      unit.anim = 'FINISHER';
      unit.animTimer = 0.55;
      unit.attackCooldown = 0.45;

      const abilityType = def?.abilityType ?? 'SINGLE_BURST';
      if (abilityType === 'AOE_NUKE') {
        const hits = enemies.slice(0, 4);
        for (const e of hits) {
          applyDamageToUnit(unit, e, baseAbilityDmg * 0.85, true, false, state);
          state.vfx.push({
            id: `vfx-${Date.now()}-${Math.random()}`,
            fromRow: unit.row,
            fromCol: unit.col,
            toRow: e.row,
            toCol: e.col,
            color: unit.side === 'PLAYER' ? '#FBBF24' : '#F43F5E',
            kind: 'SKILL_BURST',
            ttl: 0.4,
          });
        }
      } else if (abilityType === 'TEAM_HEAL_NUKE') {
        applyDamageToUnit(unit, target, baseAbilityDmg, true, false, state);
        if (unit.charId === 'PR-005') {
          state.vfx.push({
            id: `vfx-${Date.now()}-${Math.random()}`,
            fromRow: unit.row,
            fromCol: unit.col,
            toRow: target.row,
            toCol: target.col,
            color: '#FACC15',
            kind: 'SKILL_BURST',
            customVfxKind: 'OOO_SCANNING_FINISHER',
            ttl: 0.52,
          });
        }
        const allies = units.filter((a) => a.side === unit.side && a.hp > 0);
        for (const ally of allies) {
          const healAmt = Math.round(ally.maxHp * 0.2 * apMult);
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
          unit.healingDone += healAmt;
          state.popups.push({
            id: `pop-${Date.now()}-${Math.random()}`,
            row: ally.row,
            col: ally.col,
            text: `+${healAmt}`,
            tone: 'heal',
            ttl: 0.75,
          });
        }
      } else if (abilityType === 'SHIELD_BASH') {
        const shieldGain = Math.round(unit.maxHp * 0.36 * apMult);
        unit.shield += shieldGain;
        state.popups.push({
          id: `pop-${Date.now()}-${Math.random()}`,
          row: unit.row,
          col: unit.col,
          text: `+${shieldGain} SHD`,
          tone: 'shield',
          ttl: 0.75,
        });
        for (const e of enemies.filter((en) => hexDistance(unit.row, unit.col, en.row, en.col) <= 2)) {
          applyDamageToUnit(unit, e, baseAbilityDmg, true, false, state);
        }
      } else if (abilityType === 'TEAM_BUFF') {
        const allies = units.filter((a) => a.side === unit.side && a.hp > 0);
        for (const ally of allies) {
          ally.atk = Math.round(ally.atk * 1.15);
          ally.shield += Math.round(ally.maxHp * 0.14);
        }
        applyDamageToUnit(unit, target, baseAbilityDmg, true, false, state);
      } else if (abilityType === 'BACKLINE_STRIKE') {
        const furthest = [...enemies].sort(
          (a, b) => hexDistance(unit.row, unit.col, b.row, b.col) - hexDistance(unit.row, unit.col, a.row, a.col)
        )[0];
        applyDamageToUnit(unit, furthest || target, baseAbilityDmg * 1.1, true, false, state);
        state.vfx.push({
          id: `vfx-${Date.now()}-${Math.random()}`,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: (furthest || target).row,
          toCol: (furthest || target).col,
          color: '#EC4899',
          kind: 'SLASH',
          ttl: 0.36,
        });
      } else {
        applyDamageToUnit(unit, target, baseAbilityDmg, true, false, state);
        state.vfx.push({
          id: `vfx-${Date.now()}-${Math.random()}`,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          color: '#38BDF8',
          kind: 'SKILL_BURST',
          ttl: 0.36,
        });
      }

      const abilityLabel = def?.abilityName || unit.enemyDef?.skillName || 'Skill';
      state.castEvents!.push({
        uid: unit.uid,
        charId: unit.charId,
        star: unit.star,
        side: unit.side,
        abilityName: abilityLabel,
      });
      if (logs.length < 18) {
        logs.unshift(`${unit.name} (${unit.star}★) ใช้ ${abilityLabel}!`);
      }
      continue;
    }

    // Attack if in range
    if (minDist <= unit.range) {
      unit.attackCooldown -= dt;
      if (unit.attackCooldown <= 0) {
        const sharpMult = 1 + (unit.sharpshooterStacks * unit.sharpshooterGainPct) / 100;
        const effectiveAs = Math.min(3.5, unit.attackSpeed * sharpMult * (overtime ? 1.6 : 1));
        unit.attackCooldown = 1 / effectiveAs;

        unit.hitCounter += 1;
        if (unit.sharpshooterGainPct > 0 && unit.sharpshooterStacks < unit.sharpshooterMaxStacks) {
          unit.sharpshooterStacks += 1;
        }

        const isReiwaProc = unit.reiwaBonusPct > 0 && unit.hitCounter % 3 === 0;
        const dmg = isReiwaProc ? unit.atk * (1 + unit.reiwaBonusPct / 100) : unit.atk;

        unit.anim =
          unit.charId === 'PR-005'
            ? unit.hitCounter % 3 === 0
              ? 'SLASH'
              : 'ATTACK'
            : unit.range > 1
              ? 'ATTACK'
              : 'SLASH';
        unit.animTimer = 0.28;
        unit.mana = Math.min(unit.maxMana, unit.mana + 12);

        applyDamageToUnit(unit, target, dmg, false, isReiwaProc && unit.reiwaTrueDmg, state);
        state.attackHits = (state.attackHits || 0) + 1;
        state.vfx.push({
          id: `vfx-${Date.now()}-${Math.random()}`,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          color: unit.range > 1 ? (unit.side === 'PLAYER' ? '#38BDF8' : '#FB7185') : '#FDE047',
          kind: unit.range > 1 ? 'BEAM' : 'SLASH',
          ...(unit.charId === 'PR-005'
            ? {
                customVfxKind: resolveOooOnHitVfxKind({
                  action: 'BASIC',
                  isCrit: unit.hitCounter % 3 === 0,
                  hitIndex: unit.hitCounter,
                }),
              }
            : {}),
          ttl: unit.charId === 'PR-005' ? 0.44 : 0.24,
        });
      }
    } else {
      // Move closer to target
      unit.moveCooldown -= dt;
      if (unit.moveCooldown <= 0) {
        unit.moveCooldown = overtime ? 0.22 : 0.38;
        const neighbors = [
          [unit.row - 1, unit.col],
          [unit.row + 1, unit.col],
          [unit.row, unit.col - 1],
          [unit.row, unit.col + 1],
          [unit.row - 1, unit.row % 2 === 0 ? unit.col - 1 : unit.col + 1],
          [unit.row + 1, unit.row % 2 === 0 ? unit.col - 1 : unit.col + 1],
        ];
        let bestMove: [number, number] | null = null;
        let bestDist = minDist;
        for (const [nr, nc] of neighbors) {
          if (nr < 0 || nr >= CHESS_ROWS || nc < 0 || nc >= CHESS_COLS) continue;
          if (occupied.has(`${nr},${nc}`)) continue;
          const d = hexDistance(nr, nc, target.row, target.col);
          if (d < bestDist) {
            bestDist = d;
            bestMove = [nr, nc];
          }
        }
        if (bestMove) {
          occupied.delete(`${unit.row},${unit.col}`);
          unit.row = bestMove[0];
          unit.col = bestMove[1];
          occupied.add(`${unit.row},${unit.col}`);
          unit.anim = 'RUN';
          unit.animTimer = 0.25;
        }
      }
    }
  }

  const playerAlive = units.filter((u) => u.side === 'PLAYER' && u.hp > 0);
  const enemyAlive = units.filter((u) => u.side === 'ENEMY' && u.hp > 0);
  state.playerSurvivors = playerAlive.length;
  state.enemySurvivors = enemyAlive.length;

  if (playerAlive.length === 0 && enemyAlive.length === 0) {
    state.finished = true;
    state.winner = 'DRAW';
  } else if (enemyAlive.length === 0) {
    state.finished = true;
    state.winner = 'PLAYER';
  } else if (playerAlive.length === 0) {
    state.finished = true;
    state.winner = 'ENEMY';
  } else if (nextElapsed >= 36000) {
    state.finished = true;
    state.winner = playerAlive.length >= enemyAlive.length ? 'PLAYER' : 'ENEMY';
  }

  return state;
}

export function pickRandomAugments(excludeIds: string[], count = 3): ChessAugmentDef[] {
  const pool = CHESS_AUGMENTS.filter((a) => !excludeIds.includes(a.id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

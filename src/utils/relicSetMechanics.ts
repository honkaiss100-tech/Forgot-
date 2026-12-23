import { RelicSetId } from '../types/game';
import { BaseCombatUnit, CombatStatAdapter } from './skillEffectResolver';

export interface RelicTriggerState {
  usedThisTurn: Set<string>;
  cooldowns: Record<string, number>;
  teamActiveCount: number;
  ghostShieldUsed: Record<string, boolean>;
  saberBurnExtended: Record<string, boolean>;
  lastAllyTargetUid: string | null;
}

export function createRelicTriggerState(): RelicTriggerState {
  return {
    usedThisTurn: new Set<string>(),
    cooldowns: {},
    teamActiveCount: 0,
    ghostShieldUsed: {},
    saberBurnExtended: {},
    lastAllyTargetUid: null,
  };
}

function getCdKey(uid: string, setId: RelicSetId): string {
  return `${uid}:${setId}`;
}

export function isRelic4PcReady(state: RelicTriggerState, uid: string, setId: RelicSetId): boolean {
  return (state.cooldowns[getCdKey(uid, setId)] || 0) <= 0;
}

export function setRelic4PcCooldown(state: RelicTriggerState, uid: string, setId: RelicSetId, turns: number): void {
  state.cooldowns[getCdKey(uid, setId)] = turns;
}

export function markRelicUsedThisTurn(state: RelicTriggerState, uid: string, setId: RelicSetId): boolean {
  const key = getCdKey(uid, setId);
  if (state.usedThisTurn.has(key)) return false;
  state.usedThisTurn.add(key);
  return true;
}

export function resetRelicTurnFlagsAndTickCooldowns(state: RelicTriggerState, actorUid: string): void {
  state.usedThisTurn.clear();
  Object.keys(state.cooldowns).forEach((k) => {
    if (k.startsWith(`${actorUid}:`) && state.cooldowns[k] > 0) {
      state.cooldowns[k] -= 1;
    }
  });
}

export function has4PcSet(sets: RelicSetId[] | undefined, setId: RelicSetId): boolean {
  return Boolean(sets && sets.includes(setId));
}

export interface RelicSetEffectPopup {
  uid: string;
  text: string;
  kind: 'heal' | 'buff' | 'damage' | 'crit';
}

export function applyBattleStartRelicEffects<T extends BaseCombatUnit & { relic4PcSets?: RelicSetId[] }>(
  units: T[]
): { units: T[]; logs: string[]; popups: RelicSetEffectPopup[] } {
  const next = units.map((u) => ({ ...u }));
  const logs: string[] = [];
  const popups: RelicSetEffectPopup[] = [];

  const driveWearers = next.filter((u) => u.side === 'HERO' && u.hp > 0 && has4PcSet(u.relic4PcSets, 'drive-handle'));
  if (driveWearers.length > 0) {
    let fastestIdx = -1;
    let fastestSpd = -1;
    next.forEach((u, i) => {
      if (u.side === 'ENEMY' && u.hp > 0 && u.spd > fastestSpd) {
        fastestSpd = u.spd;
        fastestIdx = i;
      }
    });
    if (fastestIdx >= 0 && next[fastestIdx].immunityTurns <= 0) {
      next[fastestIdx] = {
        ...next[fastestIdx],
        spdDebuffPct: Math.max(next[fastestIdx].spdDebuffPct, 10),
        spdDebuffTurns: Math.max(next[fastestIdx].spdDebuffTurns, 1),
      };
      popups.push({ uid: next[fastestIdx].uid, text: 'SPD -10% (DRIVE 4PC)', kind: 'damage' });
      logs.push(`⚙ [Drive 4-Pc] ลด SPD ${next[fastestIdx].name} 10% (1 เทิร์น)`);
    }
  }

  return { units: next, logs, popups };
}

export function applyTurnStartRelicEffects<T extends BaseCombatUnit & { relic4PcSets?: RelicSetId[] }>(
  units: T[],
  actorUid: string,
  state: RelicTriggerState
): { units: T[]; logs: string[]; popups: RelicSetEffectPopup[] } {
  resetRelicTurnFlagsAndTickCooldowns(state, actorUid);
  const next = units.map((u) => ({ ...u }));
  const logs: string[] = [];
  const popups: RelicSetEffectPopup[] = [];

  const actorIdx = next.findIndex((u) => u.uid === actorUid);
  if (actorIdx < 0) return { units: next, logs, popups };
  const actor = next[actorIdx];

  // Hibiki 4-Pc: If wearer has Rider HP Regen buff, heal lowest-HP ally for 6% of wearer's MAX HP
  if (actor.hp > 0 && actor.regenTurns > 0 && has4PcSet(actor.relic4PcSets, 'hibiki-ongekibou')) {
    let lowestIdx = -1;
    let lowestRatio = 2;
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0) {
        const ratio = u.hp / Math.max(1, u.maxHp);
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          lowestIdx = i;
        }
      }
    });
    if (lowestIdx >= 0 && next[lowestIdx].hp < next[lowestIdx].maxHp) {
      const healAmt = Math.max(1, Math.round(actor.maxHp * 0.06));
      const newHp = Math.min(next[lowestIdx].maxHp, next[lowestIdx].hp + healAmt);
      const healed = newHp - next[lowestIdx].hp;
      if (healed > 0) {
        next[lowestIdx] = { ...next[lowestIdx], hp: newHp };
        popups.push({ uid: next[lowestIdx].uid, text: `+${healed} HP (HIBIKI 4PC)`, kind: 'heal' });
        logs.push(`♫ [Hibiki 4-Pc] ฟื้นฟู ${next[lowestIdx].name} +${healed.toLocaleString()} HP`);
      }
    }
  }

  return { units: next, logs, popups };
}

export function applyPostHitRelicEffects<T extends BaseCombatUnit & { relic4PcSets?: RelicSetId[] }>(params: {
  units: T[];
  actorUid: string;
  targetUid: string;
  actionType: 'BASIC' | 'ACTIVE' | 'ULTIMATE';
  isCrit: boolean;
  wasDebuffedBefore: boolean;
  wasBurningBefore: boolean;
  wasDefDownBefore: boolean;
  wasMarkedBefore: boolean;
  hadBuffBefore: boolean;
  dispelledCount: number;
  appliedDefDown: boolean;
  targetCount: number;
  adapter: CombatStatAdapter<T>;
  state: RelicTriggerState;
  lifestealPct?: number;
  damageDealt: number;
}): {
  units: T[];
  bonusDamage: number;
  logs: string[];
  popups: RelicSetEffectPopup[];
} {
  const {
    actorUid,
    targetUid,
    actionType,
    isCrit,
    wasDebuffedBefore,
    wasBurningBefore,
    wasDefDownBefore,
    wasMarkedBefore,
    hadBuffBefore,
    dispelledCount,
    appliedDefDown,
    targetCount,
    adapter,
    state,
    lifestealPct = 0,
    damageDealt,
  } = params;
  const next = params.units.map((u) => ({ ...u }));
  const logs: string[] = [];
  const popups: RelicSetEffectPopup[] = [];
  let bonusDamage = 0;

  const aIdx = next.findIndex((u) => u.uid === actorUid);
  const tIdx = next.findIndex((u) => u.uid === targetUid);
  if (aIdx < 0 || tIdx < 0) return { units: next, bonusDamage, logs, popups };

  const actor = next[aIdx];
  const sets = actor.relic4PcSets;

  // 2-Pc Lifesteal (Kiva)
  if (lifestealPct > 0 && damageDealt > 0 && actor.hp > 0) {
    const healAmt = Math.max(1, Math.round((damageDealt * lifestealPct) / 100));
    const newHp = Math.min(actor.maxHp, actor.hp + healAmt);
    if (newHp > actor.hp) {
      next[aIdx] = { ...next[aIdx], hp: newHp };
      popups.push({ uid: actorUid, text: `+${(newHp - actor.hp).toLocaleString()} HP`, kind: 'heal' });
    }
  }

  // Kuuga 4-Pc: Attacking Burn or DEF-down enemy deals +25% ATK bonus dmg (1/turn)
  if ((wasBurningBefore || wasDefDownBefore) && has4PcSet(sets, 'kuuga-arcle') && markRelicUsedThisTurn(state, actorUid, 'kuuga-arcle')) {
    bonusDamage += Math.round(actor.atk * 0.25);
    popups.push({ uid: targetUid, text: 'KUUGA 4PC +25% ATK', kind: 'crit' });
  }

  // Geats 4-Pc: Crit vs unbuffed target deals +20% ATK bonus dmg (1/turn)
  if (isCrit && !hadBuffBefore && has4PcSet(sets, 'geats-desire') && markRelicUsedThisTurn(state, actorUid, 'geats-desire')) {
    bonusDamage += Math.round(actor.atk * 0.2);
    popups.push({ uid: targetUid, text: 'GEATS 4PC +20% ATK', kind: 'crit' });
  }

  // Revi 4-Pc: Single-target attack if an ally just attacked the same target -> +15% ATK bonus dmg
  if (targetCount === 1 && state.lastAllyTargetUid === targetUid && has4PcSet(sets, 'revi-vistamp')) {
    bonusDamage += Math.round(actor.atk * 0.15);
    popups.push({ uid: targetUid, text: 'REVI 4PC +15% ATK', kind: 'crit' });
  }

  // Blade 4-Pc: Basic/Active on debuffed enemy -> DEF -8% (1T, non-stacking with higher)
  if ((actionType === 'BASIC' || actionType === 'ACTIVE') && wasDebuffedBefore && has4PcSet(sets, 'blade-rouzer')) {
    const curDefDown = adapter.getDefDebuffPct(next[tIdx]);
    if (next[tIdx].immunityTurns <= 0 && curDefDown < 8) {
      next[tIdx] = adapter.setDefDebuff(next[tIdx], 8, Math.max(next[tIdx].defDebuffTurns, 1));
      popups.push({ uid: targetUid, text: 'DEF -8% (BLADE 4PC)', kind: 'damage' });
    }
  }

  // Kiva 4-Pc: Attacking debuffed target -> +6 Energy (1/turn)
  if (wasDebuffedBefore && has4PcSet(sets, 'kiva-zanvat') && markRelicUsedThisTurn(state, actorUid, 'kiva-zanvat')) {
    next[aIdx] = { ...next[aIdx], energy: Math.min(100, next[aIdx].energy + 6) };
    popups.push({ uid: actorUid, text: '+6 EN (KIVA 4PC)', kind: 'buff' });
  }

  // Saber 4-Pc: Attacking Burning target -> extend Burn +1T (max 3T, 1/battle)
  if (wasBurningBefore && has4PcSet(sets, 'saber-rekka') && !state.saberBurnExtended[actorUid]) {
    state.saberBurnExtended[actorUid] = true;
    const nextBurn = Math.min(3, Math.max(next[tIdx].burnTurns, 1) + 1);
    next[tIdx] = { ...next[tIdx], burnTurns: nextBurn };
    popups.push({ uid: targetUid, text: `BURN ${nextBurn}T (SABER)`, kind: 'damage' });
    logs.push(`🔥 [Saber 4-Pc] ยืดระยะเวลา Burn เป็น ${nextBurn} เทิร์น`);
  }

  // Faiz 4-Pc: Attacking marked target -> Crit Rate +12% (1T)
  if (wasMarkedBefore && has4PcSet(sets, 'faiz-smartbrain')) {
    next[aIdx] = {
      ...next[aIdx],
      critBuffPct: Math.max(next[aIdx].critBuffPct, 12),
      critBuffTurns: Math.max(next[aIdx].critBuffTurns, 1),
    };
    popups.push({ uid: actorUid, text: 'CRIT +12% (FAIZ 4PC)', kind: 'buff' });
  }

  // RID 4-Pc: Successfully dispelling enemy buff -> ATK/DMG +12% (1T)
  if (dispelledCount > 0 && has4PcSet(sets, 'rid-breaker')) {
    next[aIdx] = adapter.setAtkBuff(
      next[aIdx],
      Math.max(adapter.getAtkBuffPct(next[aIdx]), 12),
      Math.max(next[aIdx].atkBuffTurns, 1)
    );
    popups.push({ uid: actorUid, text: 'DMG +12% (RID 4PC)', kind: 'buff' });
  }

  // W 4-Pc: Applying DEF Down -> target Vuln +8% (1T)
  if (appliedDefDown && has4PcSet(sets, 'w-trigger') && next[tIdx].immunityTurns <= 0) {
    next[tIdx] = {
      ...next[tIdx],
      vulnPct: Math.max(next[tIdx].vulnPct, 8),
      vulnTurns: Math.max(next[tIdx].vulnTurns, 1),
    };
    popups.push({ uid: targetUid, text: 'VULN +8% (W 4PC)', kind: 'damage' });
  }

  if (dispelledCount > 0 && has4PcSet(sets, 'decade-booker')) {
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0) {
        next[i] = adapter.setDefBuff(u, Math.max(adapter.getDefBuffPct(u), 8), Math.max(u.defBuffTurns, 1));
      }
    });
    popups.push({ uid: actorUid, text: 'RES +8% TEAM (DECADE)', kind: 'buff' });
  }

  if (actor.side === 'HERO') {
    state.lastAllyTargetUid = targetUid;
  }

  return { units: next, bonusDamage, logs, popups };
}

export function applyPostActionRelicEffects<T extends BaseCombatUnit & { relic4PcSets?: RelicSetId[] }>(params: {
  units: T[];
  actorUid: string;
  actionType: 'BASIC' | 'ACTIVE' | 'ULTIMATE';
  didHealAlly: boolean;
  didCleanseTeam: boolean;
  didCleanseAlly: boolean;
  didGrantShield: boolean;
  didGrantAtkOrDefBuff: boolean;
  didAdvanceAction: boolean;
  didGrantDmgCut: boolean;
  didSpreadBuff: boolean;
  didGrantSpdBuff: boolean;
  lastShieldAmount: number;
  adapter: CombatStatAdapter<T>;
  state: RelicTriggerState;
}): { units: T[]; logs: string[]; popups: RelicSetEffectPopup[] } {
  const {
    actorUid,
    actionType,
    didHealAlly,
    didCleanseTeam,
    didCleanseAlly,
    didGrantShield,
    didGrantAtkOrDefBuff,
    didAdvanceAction,
    didGrantDmgCut,
    didSpreadBuff,
    didGrantSpdBuff,
    lastShieldAmount,
    adapter,
    state,
  } = params;
  const next = params.units.map((u) => ({ ...u }));
  const logs: string[] = [];
  const popups: RelicSetEffectPopup[] = [];

  const aIdx = next.findIndex((u) => u.uid === actorUid);
  if (aIdx < 0 || next[aIdx].hp <= 0) return { units: next, logs, popups };
  const actor = next[aIdx];
  const sets = actor.relic4PcSets;

  // Track team Active Skill counter for Zero-One 4-Pc
  if (actionType === 'ACTIVE' && actor.side === 'HERO') {
    state.teamActiveCount += 1;
    if (state.teamActiveCount % 3 === 0) {
      next.forEach((u, i) => {
        if (u.side === 'HERO' && u.hp > 0 && has4PcSet(u.relic4PcSets, 'zeroone-rising')) {
          next[i] = { ...u, spdBuffPct: Math.max(u.spdBuffPct, 15), spdBuffTurns: Math.max(u.spdBuffTurns, 1) };
          popups.push({ uid: u.uid, text: 'SPD +15% (01 4PC)', kind: 'buff' });
        }
      });
    }
  }

  // Hyper Muteki 4-Pc: Active Skill grants Rider Shield (12% MAX HP, 1T)
  if (actionType === 'ACTIVE' && has4PcSet(sets, 'hypermuteki-golden')) {
    const shAmt = Math.round(actor.maxHp * 0.12);
    next[aIdx] = {
      ...next[aIdx],
      shieldHp: Math.max(next[aIdx].shieldHp, shAmt),
      maxShieldHp: Math.max(next[aIdx].maxShieldHp, shAmt),
    };
    popups.push({ uid: actorUid, text: `SHLD +${shAmt} (MUTEKI)`, kind: 'buff' });
  }

  // OOO 4-Pc: Active Skill randomly grants ATK +10% or DEF +10% to weakest ally (1T)
  if (actionType === 'ACTIVE' && has4PcSet(sets, 'ooo-medajalibur')) {
    let weakIdx = -1;
    let weakRatio = 2;
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0) {
        const ratio = u.hp / Math.max(1, u.maxHp);
        if (ratio < weakRatio) {
          weakRatio = ratio;
          weakIdx = i;
        }
      }
    });
    if (weakIdx >= 0) {
      if (Math.random() < 0.5) {
        next[weakIdx] = adapter.setAtkBuff(next[weakIdx], Math.max(adapter.getAtkBuffPct(next[weakIdx]), 10), Math.max(next[weakIdx].atkBuffTurns, 1));
        popups.push({ uid: next[weakIdx].uid, text: 'ATK +10% (OOO)', kind: 'buff' });
      } else {
        next[weakIdx] = adapter.setDefBuff(next[weakIdx], Math.max(adapter.getDefBuffPct(next[weakIdx]), 10), Math.max(next[weakIdx].defBuffTurns, 1));
        popups.push({ uid: next[weakIdx].uid, text: 'DEF +10% (OOO)', kind: 'buff' });
      }
    }
  }

  // Den-O 4-Pc: Active Skill gives +8 Energy to lowest-energy ally (2T CD)
  if (actionType === 'ACTIVE' && has4PcSet(sets, 'deno-dengasher') && isRelic4PcReady(state, actorUid, 'deno-dengasher')) {
    let lowIdx = -1;
    let lowEn = 999;
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0 && u.energy < lowEn) {
        lowEn = u.energy;
        lowIdx = i;
      }
    });
    if (lowIdx >= 0) {
      setRelic4PcCooldown(state, actorUid, 'deno-dengasher', 2);
      next[lowIdx] = { ...next[lowIdx], energy: Math.min(100, next[lowIdx].energy + 8) };
      popups.push({ uid: next[lowIdx].uid, text: '+8 EN (DEN-O 4PC)', kind: 'buff' });
    }
  }

  // Zi-O 4-Pc: Active Skill healing/cleansing grants target SPD +10% (1T, 2T CD)
  if (actionType === 'ACTIVE' && (didHealAlly || didCleanseAlly || didCleanseTeam) && has4PcSet(sets, 'zio-chronicle') && isRelic4PcReady(state, actorUid, 'zio-chronicle')) {
    setRelic4PcCooldown(state, actorUid, 'zio-chronicle', 2);
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0) {
        next[i] = { ...u, spdBuffPct: Math.max(u.spdBuffPct, 10), spdBuffTurns: Math.max(u.spdBuffTurns, 1) };
      }
    });
    popups.push({ uid: actorUid, text: 'SPD +10% (ZI-O 4PC)', kind: 'buff' });
  }

  // Kabuto 4-Pc: Advancing team Action Order grants wearer ATK +10% (1T)
  if (didAdvanceAction && has4PcSet(sets, 'kabuto-zecter')) {
    next[aIdx] = adapter.setAtkBuff(next[aIdx], Math.max(adapter.getAtkBuffPct(next[aIdx]), 10), Math.max(next[aIdx].atkBuffTurns, 1));
    popups.push({ uid: actorUid, text: 'ATK +10% (KABUTO)', kind: 'buff' });
  }

  // Faiz 4-Pc: Using SPD buff grants Crit Rate +12% (1T)
  if (didGrantSpdBuff && has4PcSet(sets, 'faiz-smartbrain')) {
    next[aIdx] = { ...next[aIdx], critBuffPct: Math.max(next[aIdx].critBuffPct, 12), critBuffTurns: Math.max(next[aIdx].critBuffTurns, 1) };
    popups.push({ uid: actorUid, text: 'CRIT +12% (FAIZ)', kind: 'buff' });
  }

  // Agito 4-Pc: Receiving stat buff grants Crit DMG/Buff boost (2T)
  if ((didGrantAtkOrDefBuff || didGrantSpdBuff) && has4PcSet(sets, 'agito-flame')) {
    next[aIdx] = { ...next[aIdx], critBuffPct: Math.max(next[aIdx].critBuffPct, 12), critBuffTurns: Math.max(next[aIdx].critBuffTurns, 2) };
    popups.push({ uid: actorUid, text: 'CRIT DMG +20% (AGITO)', kind: 'buff' });
  }

  // My-th 4-Pc: Healing ally below 50% HP grants target DEF +15% (1T, 1/turn)
  if (didHealAlly && has4PcSet(sets, 'myth-chronicle') && markRelicUsedThisTurn(state, actorUid, 'myth-chronicle')) {
    const lowIdx = next.findIndex((u) => u.side === actor.side && u.hp > 0 && u.hp / Math.max(1, u.maxHp) < 0.5);
    if (lowIdx >= 0) {
      next[lowIdx] = adapter.setDefBuff(next[lowIdx], Math.max(adapter.getDefBuffPct(next[lowIdx]), 15), Math.max(next[lowIdx].defBuffTurns, 1));
      popups.push({ uid: next[lowIdx].uid, text: 'DEF +15% (MY-TH)', kind: 'buff' });
    }
  }

  // Ex-Aid 4-Pc: Healing team boosts highest-HP ally CRIT DMG +12% (1T)
  if (didHealAlly && has4PcSet(sets, 'exaid-gashacon')) {
    let hiIdx = -1;
    let hiHp = -1;
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0 && u.hp > hiHp) {
        hiHp = u.hp;
        hiIdx = i;
      }
    });
    if (hiIdx >= 0) {
      next[hiIdx] = { ...next[hiIdx], critBuffPct: Math.max(next[hiIdx].critBuffPct, 8), critBuffTurns: Math.max(next[hiIdx].critBuffTurns, 1) };
      popups.push({ uid: next[hiIdx].uid, text: 'CRIT DMG +12% (EX-AID)', kind: 'buff' });
    }
  }

  // Gotchard 4-Pc: Cleansing ally grants Nano-Repair (5% HP Regen, 1T)
  if ((didCleanseAlly || didCleanseTeam) && has4PcSet(sets, 'gotchard-alchemy')) {
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0) {
        next[i] = { ...u, regenPct: Math.max(u.regenPct, 5), regenTurns: Math.max(u.regenTurns, 1) };
      }
    });
    popups.push({ uid: actorUid, text: 'NANO-REPAIR 5% (GOTCHARD)', kind: 'heal' });
  }

  // Wizard 4-Pc: Cleansing team grants DEF/RES +10% (1T)
  if (didCleanseTeam && has4PcSet(sets, 'wizard-swordgun')) {
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0) {
        next[i] = adapter.setDefBuff(u, Math.max(adapter.getDefBuffPct(u), 10), Math.max(u.defBuffTurns, 1));
      }
    });
    popups.push({ uid: actorUid, text: 'MAGIC RES +10% (WIZARD)', kind: 'buff' });
  }

  // Decade 4-Pc: Spreading buffs grants team RES/DEF +8% (1T)
  if (didSpreadBuff && has4PcSet(sets, 'decade-booker')) {
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0) {
        next[i] = adapter.setDefBuff(u, Math.max(adapter.getDefBuffPct(u), 8), Math.max(u.defBuffTurns, 1));
      }
    });
    popups.push({ uid: actorUid, text: 'RES +8% TEAM (DECADE)', kind: 'buff' });
  }

  // Fourze 4-Pc: Shielding allies heals them for 6% of shield value
  if (didGrantShield && lastShieldAmount > 0 && has4PcSet(sets, 'fourze-barizun')) {
    const healAmt = Math.max(1, Math.round(lastShieldAmount * 0.06));
    next.forEach((u, i) => {
      if (u.side === actor.side && u.hp > 0 && u.hp < u.maxHp) {
        next[i] = { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
      }
    });
    popups.push({ uid: actorUid, text: `+${healAmt} HP (FOURZE 4PC)`, kind: 'heal' });
  }

  // Gavv 4-Pc: Gaining a new shield grants DEF +12% (1T)
  if (didGrantShield && has4PcSet(sets, 'gavv-gochizo')) {
    next[aIdx] = adapter.setDefBuff(next[aIdx], Math.max(adapter.getDefBuffPct(next[aIdx]), 12), Math.max(next[aIdx].defBuffTurns, 1));
    popups.push({ uid: actorUid, text: 'DEF +12% (GAVV)', kind: 'buff' });
  }

  // Gaim 4-Pc: Granting Defensive Ward / DMG cut grants wearer DEF +15% (1T)
  if (didGrantDmgCut && has4PcSet(sets, 'gaim-musou')) {
    next[aIdx] = adapter.setDefBuff(next[aIdx], Math.max(adapter.getDefBuffPct(next[aIdx]), 15), Math.max(next[aIdx].defBuffTurns, 1));
    popups.push({ uid: actorUid, text: 'DEF +15% (GAIM)', kind: 'buff' });
  }

  // Build 4-Pc: Granting ATK/DEF Up to allies grants wearer +6 Energy (1/turn)
  if (didGrantAtkOrDefBuff && has4PcSet(sets, 'build-pandora') && markRelicUsedThisTurn(state, actorUid, 'build-pandora')) {
    next[aIdx] = { ...next[aIdx], energy: Math.min(100, next[aIdx].energy + 6) };
    popups.push({ uid: actorUid, text: '+6 EN (BUILD 4PC)', kind: 'buff' });
  }

  return { units: next, logs, popups };
}

export function applyOnHitRelicDefenses<T extends BaseCombatUnit & { relic4PcSets?: RelicSetId[] }>(params: {
  defender: T;
  attacker: T;
  shieldWasHit: boolean;
  state: RelicTriggerState;
}): {
  nextDefender: T;
  nextAttacker: T;
  popups: RelicSetEffectPopup[];
  crystalCounterDmg: number;
} {
  const { shieldWasHit, state } = params;
  let nextDefender = { ...params.defender };
  let nextAttacker = { ...params.attacker };
  const popups: RelicSetEffectPopup[] = [];
  let crystalCounterDmg = 0;

  const sets = nextDefender.relic4PcSets;

  // Mao (Cristal) 4-Pc: When Energy Barrier is hit/breaks -> 80% ATK crystal damage to attacker (1/turn)
  if (shieldWasHit && has4PcSet(sets, 'mao-crystal') && markRelicUsedThisTurn(state, nextDefender.uid, 'mao-crystal')) {
    crystalCounterDmg = Math.max(1, Math.round(nextDefender.atk * 0.8));
    nextAttacker = { ...nextAttacker, hp: Math.max(0, nextAttacker.hp - crystalCounterDmg) };
    popups.push({ uid: nextAttacker.uid, text: `CRYSTAL -${crystalCounterDmg}`, kind: 'damage' });
  }

  // Zeztz 4-Pc: When blocking/shielding damage -> attacker ATK -10% (1T, 1/turn)
  if (shieldWasHit && has4PcSet(sets, 'zeztz-dream') && markRelicUsedThisTurn(state, nextDefender.uid, 'zeztz-dream')) {
    if (nextAttacker.immunityTurns <= 0) {
      nextAttacker = {
        ...nextAttacker,
        atkDebuffPct: Math.max(nextAttacker.atkDebuffPct, 10),
        atkDebuffTurns: Math.max(nextAttacker.atkDebuffTurns, 1),
      };
      popups.push({ uid: nextAttacker.uid, text: 'ATK -10% (ZEZTZ)', kind: 'damage' });
    }
  }

  // Ghost 4-Pc: First time HP drops below 30% in battle -> Shield 15% MAX HP (1T)
  if (
    nextDefender.hp > 0 &&
    nextDefender.hp / Math.max(1, nextDefender.maxHp) < 0.3 &&
    has4PcSet(sets, 'ghost-gangun') &&
    !state.ghostShieldUsed[nextDefender.uid]
  ) {
    state.ghostShieldUsed[nextDefender.uid] = true;
    const shAmt = Math.round(nextDefender.maxHp * 0.15);
    nextDefender = {
      ...nextDefender,
      shieldHp: Math.max(nextDefender.shieldHp, shAmt),
      maxShieldHp: Math.max(nextDefender.maxShieldHp, shAmt),
    };
    popups.push({ uid: nextDefender.uid, text: `SHLD +${shAmt} (GHOST 4PC)`, kind: 'buff' });
  }

  return { nextDefender, nextAttacker, popups, crystalCounterDmg };
}

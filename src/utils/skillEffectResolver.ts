import { SkillDefinition } from '../types/game';
import {
  cleanseTrackers,
  countUnitDebuffs,
  dispelTrackers,
  getEffectiveUnitSpd,
  UnitBuffTrackers,
} from './combatBuffEngine';

export interface BaseCombatUnit extends UnitBuffTrackers {
  uid: string;
  name: string;
  side: 'HERO' | 'ENEMY';
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  energy: number;
  atkBuffTurns: number;
  defBuffTurns: number;
  defDebuffTurns: number;
  invincibleTurns: number;
}

export interface CombatStatAdapter<T extends BaseCombatUnit> {
  getAtkBuffPct: (u: T) => number;
  setAtkBuff: (u: T, pct: number, turns: number) => T;
  getDefBuffPct: (u: T) => number;
  setDefBuff: (u: T, pct: number, turns: number) => T;
  getDefDebuffPct: (u: T) => number;
  setDefDebuff: (u: T, pct: number, turns: number) => T;
}

export interface SkillEffectPopup {
  uid: string;
  text: string;
  kind: 'HEAL' | 'BUFF' | 'DEBUFF' | 'SHIELD' | 'ENERGY';
}

export function popupKindToTone(kind: SkillEffectPopup['kind']): 'damage' | 'crit' | 'heal' | 'buff' {
  if (kind === 'HEAL') return 'heal';
  if (kind === 'DEBUFF') return 'damage';
  return 'buff';
}

export interface SkillUtilityResult<T extends BaseCombatUnit> {
  units: T[];
  logs: string[];
  popups: SkillEffectPopup[];
  bonusApDelta: number;
  extraTurnUid: string | null;
  advanceTeamPct: number;
  triggeredDropBoost: boolean;
}

function addShield<T extends BaseCombatUnit>(u: T, amount: number, isGaugeGuard = false): T {
  if (amount <= 0) return u;
  const nextShield = Math.min(Math.round(u.maxHp * 0.85), Math.max(u.shieldHp, amount));
  return {
    ...u,
    shieldHp: nextShield,
    maxShieldHp: Math.max(u.maxShieldHp, nextShield),
    gaugeGuard: u.gaugeGuard || isGaugeGuard,
  };
}

function healUnit<T extends BaseCombatUnit>(u: T, amount: number): { next: T; healed: number } {
  if (u.hp <= 0 || amount <= 0) return { next: u, healed: 0 };
  const nextHp = Math.min(u.maxHp, u.hp + amount);
  return { next: { ...u, hp: nextHp }, healed: nextHp - u.hp };
}

export function computeConditionalDamageMult<T extends BaseCombatUnit>(params: {
  actor: T;
  target: T;
  allies: T[];
  enemies: T[];
  skill: SkillDefinition;
  isUltimate: boolean;
}): { mult: number; consumedStacks: number } {
  const { actor, target, allies, enemies, skill, isUltimate } = params;
  let bonus = 0;

  const targetDebuffs = countUnitDebuffs(target);
  if (skill.bonusDmgIfDebuffedPct && targetDebuffs > 0) {
    bonus += skill.bonusDmgIfDebuffedPct / 100;
  }
  if (skill.bonusDmgIfBurningPct && target.burnTurns > 0) {
    bonus += skill.bonusDmgIfBurningPct / 100;
  }
  if (skill.bonusDmgPerDebuffPct && targetDebuffs > 0) {
    bonus += (skill.bonusDmgPerDebuffPct * Math.min(5, targetDebuffs)) / 100;
  }
  if (skill.bonusDmgPerTeamShieldPct) {
    const shieldedCount = allies.filter((a) => a.hp > 0 && a.shieldHp > 0).length;
    if (shieldedCount > 0) {
      bonus += (skill.bonusDmgPerTeamShieldPct * shieldedCount) / 100;
    }
  }
  if (skill.bonusDmgPerAliveAllyPct) {
    const aliveCount = allies.filter((a) => a.hp > 0).length;
    if (aliveCount > 0) {
      bonus += (skill.bonusDmgPerAliveAllyPct * aliveCount) / 100;
    }
  }
  if (skill.spdDiffScaling) {
    const aliveAllies = allies.filter((a) => a.hp > 0);
    const aliveEnemies = enemies.filter((e) => e.hp > 0);
    const avgAllySpd =
      aliveAllies.length > 0
        ? aliveAllies.reduce((s, a) => s + getEffectiveUnitSpd(a), 0) / aliveAllies.length
        : getEffectiveUnitSpd(actor);
    const avgEnemySpd =
      aliveEnemies.length > 0
        ? aliveEnemies.reduce((s, e) => s + getEffectiveUnitSpd(e), 0) / aliveEnemies.length
        : getEffectiveUnitSpd(target);
    const diff = Math.max(0, avgAllySpd - avgEnemySpd);
    bonus += Math.min(0.75, (diff / Math.max(40, avgEnemySpd)) * 0.85);
  }

  let consumedStacks = 0;
  if (isUltimate && actor.stackCount > 0) {
    consumedStacks = actor.stackCount;
    bonus += consumedStacks * 0.1;
  }

  // Target vulnerability mark (e.g. Faiz Photon Buster)
  if (target.vulnTurns > 0 && target.vulnPct > 0) {
    bonus += target.vulnPct / 100;
  }

  return { mult: 1 + bonus, consumedStacks };
}

export function applyHitDebuffsToTarget<T extends BaseCombatUnit>(
  target: T,
  skill: SkillDefinition,
  adapter: CombatStatAdapter<T>
): { next: T; tags: string[]; dispelled: number } {
  let next: T = { ...target };
  const tags: string[] = [];
  let dispelled = 0;

  if (skill.dispelEnemyBuffs) {
    const res = dispelTrackers(
      next,
      skill.dispelEnemyBuffs,
      (u) => adapter.setAtkBuff(u, 0, 0),
      (u) => adapter.setDefBuff(u, 0, 0)
    );
    next = res.next;
    dispelled = res.removed;
    if (dispelled > 0) tags.push(`DISPEL x${dispelled}`);
  }

  if (next.immunityTurns > 0) {
    if (
      skill.burnTurns ||
      skill.enemyDefDownPct ||
      skill.enemySpdDownPct ||
      skill.enemyAtkDownPct ||
      skill.markVulnPct ||
      skill.silenceTurns
    ) {
      tags.push('IMMUNE');
    }
    return { next, tags, dispelled };
  }

  const turns = skill.enemyDebuffTurns ?? 2;

  if (skill.enemyDefDownPct && skill.enemyDefDownPct > 0) {
    const dTurns = skill.enemyDefDownTurns ?? turns;
    next = adapter.setDefDebuff(
      next,
      Math.max(adapter.getDefDebuffPct(next), skill.enemyDefDownPct),
      Math.max(next.defDebuffTurns, dTurns)
    );
    tags.push(`DEF-${skill.enemyDefDownPct}%`);
  }
  if (skill.enemySpdDownPct && skill.enemySpdDownPct > 0) {
    next.spdDebuffPct = Math.max(next.spdDebuffPct, skill.enemySpdDownPct);
    next.spdDebuffTurns = Math.max(next.spdDebuffTurns, turns);
    tags.push(`SPD-${skill.enemySpdDownPct}%`);
  }
  if (skill.enemyAtkDownPct && skill.enemyAtkDownPct > 0) {
    next.atkDebuffPct = Math.max(next.atkDebuffPct, skill.enemyAtkDownPct);
    next.atkDebuffTurns = Math.max(next.atkDebuffTurns, turns);
    tags.push(`ATK-${skill.enemyAtkDownPct}%`);
  }
  if (skill.markVulnPct && skill.markVulnPct > 0) {
    next.vulnPct = Math.max(next.vulnPct, skill.markVulnPct);
    next.vulnTurns = Math.max(next.vulnTurns, turns);
    tags.push(`MARK+${skill.markVulnPct}%`);
  }
  if (skill.burnTurns && skill.burnTurns > 0) {
    next.burnTurns = Math.max(next.burnTurns, skill.burnTurns);
    tags.push('BURN');
  }
  if (skill.silenceTurns && skill.silenceTurns > 0) {
    next.silenceTurns = Math.max(next.silenceTurns, skill.silenceTurns);
    tags.push('SILENCE');
  }

  return { next, tags, dispelled };
}

export function applySkillUtilityEffects<T extends BaseCombatUnit>(params: {
  units: T[];
  actorUid: string;
  skill: SkillDefinition;
  adapter: CombatStatAdapter<T>;
  totalDamageDealt: number;
  isSupportAction: boolean;
  consumedStacks?: number;
  isUltimate?: boolean;
}): SkillUtilityResult<T> {
  const { actorUid, skill, adapter, totalDamageDealt, isSupportAction, consumedStacks = 0, isUltimate = false } = params;
  const units = params.units.map((u) => ({ ...u }));
  const logs: string[] = [];
  const popups: SkillEffectPopup[] = [];
  let bonusApDelta = 0;
  let extraTurnUid: string | null = null;
  let advanceTeamPct = 0;
  let triggeredDropBoost = false;

  const actorIdx = units.findIndex((u) => u.uid === actorUid);
  if (actorIdx < 0) {
    return { units, logs, popups, bonusApDelta, extraTurnUid, advanceTeamPct, triggeredDropBoost };
  }
  const actorSide = units[actorIdx].side;
  const enemySide = actorSide === 'HERO' ? 'ENEMY' : 'HERO';

  const getAliveAllyIndices = () =>
    units.map((u, i) => (u.side === actorSide && u.hp > 0 ? i : -1)).filter((i) => i >= 0);
  const getAliveEnemyIndices = () =>
    units.map((u, i) => (u.side === enemySide && u.hp > 0 ? i : -1)).filter((i) => i >= 0);

  if (consumedStacks > 0) {
    units[actorIdx] = { ...units[actorIdx], stackCount: Math.max(0, units[actorIdx].stackCount - consumedStacks) };
  }

  if (skill.gainStack && skill.gainStack > 0 && units[actorIdx].hp > 0) {
    const nextStack = Math.min(4, units[actorIdx].stackCount + skill.gainStack);
    units[actorIdx] = { ...units[actorIdx], stackCount: nextStack };
    popups.push({ uid: actorUid, text: `CARD ${nextStack}/4`, kind: 'BUFF' });
  }

  if (skill.lifestealPct && skill.lifestealPct > 0 && totalDamageDealt > 0 && units[actorIdx].hp > 0) {
    const healAmt = Math.max(1, Math.round((totalDamageDealt * skill.lifestealPct) / 100));
    const res = healUnit(units[actorIdx], healAmt);
    units[actorIdx] = res.next;
    if (res.healed > 0) {
      popups.push({ uid: actorUid, text: `+${res.healed.toLocaleString()} HP`, kind: 'HEAL' });
      logs.push(`♥ ${units[actorIdx].name} ดูดเลือดฟื้นฟู +${res.healed.toLocaleString()} HP`);
    }
  }

  const selfTurns = skill.selfBuffTurns ?? skill.buffTurns ?? 2;
  if (units[actorIdx].hp > 0) {
    if (skill.selfAtkBuffPct && skill.selfAtkBuffPct > 0) {
      units[actorIdx] = adapter.setAtkBuff(
        units[actorIdx],
        Math.max(adapter.getAtkBuffPct(units[actorIdx]), skill.selfAtkBuffPct),
        Math.max(units[actorIdx].atkBuffTurns, selfTurns)
      );
      popups.push({ uid: actorUid, text: `ATK +${skill.selfAtkBuffPct}%`, kind: 'BUFF' });
    }
    if (skill.selfDefBuffPct && skill.selfDefBuffPct > 0) {
      units[actorIdx] = adapter.setDefBuff(
        units[actorIdx],
        Math.max(adapter.getDefBuffPct(units[actorIdx]), skill.selfDefBuffPct),
        Math.max(units[actorIdx].defBuffTurns, selfTurns)
      );
      popups.push({ uid: actorUid, text: `DEF +${skill.selfDefBuffPct}%`, kind: 'BUFF' });
    }
    if (skill.selfSpdBuffPct && skill.selfSpdBuffPct > 0) {
      units[actorIdx] = {
        ...units[actorIdx],
        spdBuffPct: Math.max(units[actorIdx].spdBuffPct, skill.selfSpdBuffPct),
        spdBuffTurns: Math.max(units[actorIdx].spdBuffTurns, selfTurns),
      };
      popups.push({ uid: actorUid, text: `SPD +${skill.selfSpdBuffPct}%`, kind: 'BUFF' });
    }
    if (skill.selfCritBuffPct && skill.selfCritBuffPct > 0) {
      units[actorIdx] = {
        ...units[actorIdx],
        critBuffPct: Math.max(units[actorIdx].critBuffPct, skill.selfCritBuffPct),
        critBuffTurns: Math.max(units[actorIdx].critBuffTurns, selfTurns),
      };
      popups.push({ uid: actorUid, text: `CRIT +${skill.selfCritBuffPct}%`, kind: 'BUFF' });
    }
    if (skill.selfShieldPct && skill.selfShieldPct > 0) {
      const chance = skill.selfShieldChance ?? 1;
      if (chance >= 1 || Math.random() < chance) {
        const amt = Math.round((units[actorIdx].maxHp * skill.selfShieldPct) / 100);
        units[actorIdx] = addShield(units[actorIdx], amt, Boolean(skill.gaugeGuard));
        popups.push({
          uid: actorUid,
          text: skill.gaugeGuard ? `GUARD +${amt.toLocaleString()}` : `SHLD +${amt.toLocaleString()}`,
          kind: 'SHIELD',
        });
      }
    }
    if (skill.selfRegenPct && skill.selfRegenPct > 0) {
      const rTurns = skill.regenTurns ?? 2;
      units[actorIdx] = {
        ...units[actorIdx],
        regenPct: Math.max(units[actorIdx].regenPct, skill.selfRegenPct),
        regenTurns: Math.max(units[actorIdx].regenTurns, rTurns),
      };
      popups.push({ uid: actorUid, text: `REGEN ${rTurns}T`, kind: 'HEAL' });
    }
    if (skill.selfEnergyRegen && skill.selfEnergyRegen > 0) {
      const eTurns = skill.energyRegenTurns ?? 2;
      units[actorIdx] = {
        ...units[actorIdx],
        energyRegenAmt: Math.max(units[actorIdx].energyRegenAmt, skill.selfEnergyRegen),
        energyRegenTurns: Math.max(units[actorIdx].energyRegenTurns, eTurns),
      };
      popups.push({ uid: actorUid, text: `EN REGEN +${skill.selfEnergyRegen}`, kind: 'ENERGY' });
    }
    if (skill.selfTauntTurns && skill.selfTauntTurns > 0) {
      units[actorIdx] = {
        ...units[actorIdx],
        tauntTurns: Math.max(units[actorIdx].tauntTurns, skill.selfTauntTurns),
      };
      popups.push({ uid: actorUid, text: `TAUNT ${skill.selfTauntTurns}T`, kind: 'BUFF' });
      logs.push(`🛡 ${units[actorIdx].name} ดึงเป้าศัตรู (Taunt ${skill.selfTauntTurns} เทิร์น)`);
    }
    if (skill.selfCounterTurns && skill.selfCounterTurns > 0) {
      units[actorIdx] = {
        ...units[actorIdx],
        counterTurns: Math.max(units[actorIdx].counterTurns, skill.selfCounterTurns),
      };
      popups.push({ uid: actorUid, text: 'COUNTER READY', kind: 'BUFF' });
      logs.push(`⚡ ${units[actorIdx].name} ตั้งท่าสวนกลับอัตโนมัติ ${skill.selfCounterTurns} เทิร์น`);
    }
    if (skill.grantSelfExtraLife) {
      units[actorIdx] = { ...units[actorIdx], extraLife: true };
      popups.push({ uid: actorUid, text: 'EXTRA LIFE', kind: 'BUFF' });
      logs.push(`✦ ${units[actorIdx].name} ได้รับ Extra Life (กันตาย 1 ครั้ง)`);
    }
  }

  // Revive fallen ally (My-th Ultimate)
  if (skill.reviveAllyHpPct && skill.reviveAllyHpPct > 0) {
    const fallenIdx = units.findIndex((u) => u.side === actorSide && u.hp <= 0);
    if (fallenIdx >= 0) {
      const revivedHp = Math.max(1, Math.round((units[fallenIdx].maxHp * skill.reviveAllyHpPct) / 100));
      units[fallenIdx] = {
        ...units[fallenIdx],
        hp: revivedHp,
      };
      popups.push({ uid: units[fallenIdx].uid, text: `REVIVE +${revivedHp.toLocaleString()}`, kind: 'HEAL' });
      logs.push(`✨ ${units[actorIdx].name} ชุบชีวิต ${units[fallenIdx].name} (HP ${skill.reviveAllyHpPct}%)!`);
    }
  }

  const aliveAllies = getAliveAllyIndices();
  const teamTurns = skill.buffTurns ?? 2;

  const selectTargetAllies = (): number[] => {
    if (!skill.allyCount || skill.allyCount >= aliveAllies.length) return aliveAllies;
    const others = aliveAllies.filter((i) => i !== actorIdx);
    const pool = others.length >= skill.allyCount ? [...others] : [...aliveAllies];
    pool.sort((a, b) => {
      if (skill.allyCount === 1) return units[b].atk - units[a].atk;
      return units[a].hp / units[a].maxHp - units[b].hp / units[b].maxHp;
    });
    return pool.slice(0, skill.allyCount);
  };
  const targetAllies = selectTargetAllies();

  if (skill.randomTeamStatBuff && aliveAllies.length > 0) {
    const pct = skill.buffPercent ?? 25;
    const roll = Math.floor(Math.random() * 3);
    const label = roll === 0 ? `ATK +${pct}%` : roll === 1 ? `DEF +${pct}%` : `SPD +${pct}%`;
    aliveAllies.forEach((i) => {
      if (roll === 0) {
        units[i] = adapter.setAtkBuff(units[i], Math.max(adapter.getAtkBuffPct(units[i]), pct), Math.max(units[i].atkBuffTurns, teamTurns));
      } else if (roll === 1) {
        units[i] = adapter.setDefBuff(units[i], Math.max(adapter.getDefBuffPct(units[i]), pct), Math.max(units[i].defBuffTurns, teamTurns));
      } else {
        units[i] = { ...units[i], spdBuffPct: Math.max(units[i].spdBuffPct, pct), spdBuffTurns: Math.max(units[i].spdBuffTurns, teamTurns) };
      }
      popups.push({ uid: units[i].uid, text: label, kind: 'BUFF' });
    });
    logs.push(`🪙 ${units[actorIdx].name} สลับเหรียญ! ทั้งทีมได้รับ ${label} (${teamTurns} เทิร์น)`);
  }

  if (skill.spreadBestAllyBuff && aliveAllies.length > 0) {
    type Candidate = { score: number; label: string; apply: (u: T) => T };
    const candidates: Candidate[] = [];
    aliveAllies.forEach((i) => {
      const u = units[i];
      if (u.atkBuffTurns > 0) {
        const pct = adapter.getAtkBuffPct(u);
        candidates.push({
          score: pct * u.atkBuffTurns,
          label: `ATK +${pct}%`,
          apply: (x) => adapter.setAtkBuff(x, Math.max(adapter.getAtkBuffPct(x), pct), Math.max(x.atkBuffTurns, u.atkBuffTurns)),
        });
      }
      if (u.critBuffTurns > 0) {
        candidates.push({
          score: u.critBuffPct * u.critBuffTurns * 1.1,
          label: `CRIT +${u.critBuffPct}%`,
          apply: (x) => ({ ...x, critBuffPct: Math.max(x.critBuffPct, u.critBuffPct), critBuffTurns: Math.max(x.critBuffTurns, u.critBuffTurns) }),
        });
      }
      if (u.spdBuffTurns > 0) {
        candidates.push({
          score: u.spdBuffPct * u.spdBuffTurns,
          label: `SPD +${u.spdBuffPct}%`,
          apply: (x) => ({ ...x, spdBuffPct: Math.max(x.spdBuffPct, u.spdBuffPct), spdBuffTurns: Math.max(x.spdBuffTurns, u.spdBuffTurns) }),
        });
      }
      if (u.defBuffTurns > 0) {
        const pct = adapter.getDefBuffPct(u);
        candidates.push({
          score: pct * u.defBuffTurns * 0.9,
          label: `DEF +${pct}%`,
          apply: (x) => adapter.setDefBuff(x, Math.max(adapter.getDefBuffPct(x), pct), Math.max(x.defBuffTurns, u.defBuffTurns)),
        });
      }
      if (u.immunityTurns > 0) {
        candidates.push({
          score: 40 * u.immunityTurns,
          label: 'IMMUNITY',
          apply: (x) => ({ ...x, immunityTurns: Math.max(x.immunityTurns, u.immunityTurns) }),
        });
      }
      if (u.regenTurns > 0) {
        candidates.push({
          score: u.regenPct * u.regenTurns * 2,
          label: `REGEN +${u.regenPct}%`,
          apply: (x) => ({ ...x, regenPct: Math.max(x.regenPct, u.regenPct), regenTurns: Math.max(x.regenTurns, u.regenTurns) }),
        });
      }
    });
    candidates.sort((a, b) => b.score - a.score);
    if (candidates.length > 0) {
      const best = candidates[0];
      aliveAllies.forEach((i) => {
        units[i] = best.apply(units[i]);
        popups.push({ uid: units[i].uid, text: `COPY ${best.label}`, kind: 'BUFF' });
      });
      logs.push(`🃏 ${units[actorIdx].name} คัดลอก ${best.label} กระจายให้ทั้งทีม!`);
    } else {
      aliveAllies.forEach((i) => {
        units[i] = adapter.setAtkBuff(units[i], Math.max(adapter.getAtkBuffPct(units[i]), 18), Math.max(units[i].atkBuffTurns, 2));
        popups.push({ uid: units[i].uid, text: 'ATK +18%', kind: 'BUFF' });
      });
      logs.push(`🃏 ${units[actorIdx].name} ใช้ Attack Ride มอบ ATK +18% ทั้งทีม (2 เทิร์น)`);
    }
  }

  if (skill.explicitEffectsOnly && skill.target === 'TEAM_ATK_BUFF' && skill.buffPercent && !skill.randomTeamStatBuff) {
    targetAllies.forEach((i) => {
      units[i] = adapter.setAtkBuff(
        units[i],
        Math.max(adapter.getAtkBuffPct(units[i]), skill.buffPercent!),
        Math.max(units[i].atkBuffTurns, teamTurns)
      );
      popups.push({ uid: units[i].uid, text: `ATK +${skill.buffPercent}%`, kind: 'BUFF' });
    });
  }
  if (skill.explicitEffectsOnly && skill.target === 'TEAM_DEF_BUFF' && skill.buffPercent) {
    targetAllies.forEach((i) => {
      units[i] = adapter.setDefBuff(
        units[i],
        Math.max(adapter.getDefBuffPct(units[i]), skill.buffPercent!),
        Math.max(units[i].defBuffTurns, teamTurns)
      );
      popups.push({ uid: units[i].uid, text: `DEF +${skill.buffPercent}%`, kind: 'BUFF' });
    });
  }

  if (skill.teamAtkBuffPercent && skill.teamAtkBuffPercent > 0) {
    const aTurns = skill.teamAtkBuffTurns ?? teamTurns;
    aliveAllies.forEach((i) => {
      units[i] = adapter.setAtkBuff(
        units[i],
        Math.max(adapter.getAtkBuffPct(units[i]), skill.teamAtkBuffPercent!),
        Math.max(units[i].atkBuffTurns, aTurns)
      );
      popups.push({ uid: units[i].uid, text: `ATK +${skill.teamAtkBuffPercent}%`, kind: 'BUFF' });
    });
  }

  if (skill.teamDefBuffPct && skill.teamDefBuffPct > 0) {
    targetAllies.forEach((i) => {
      units[i] = adapter.setDefBuff(
        units[i],
        Math.max(adapter.getDefBuffPct(units[i]), skill.teamDefBuffPct!),
        Math.max(units[i].defBuffTurns, teamTurns)
      );
      popups.push({ uid: units[i].uid, text: `DEF +${skill.teamDefBuffPct}%`, kind: 'BUFF' });
    });
  }

  if (skill.teamSpdBuffPct && skill.teamSpdBuffPct > 0) {
    aliveAllies.forEach((i) => {
      units[i] = {
        ...units[i],
        spdBuffPct: Math.max(units[i].spdBuffPct, skill.teamSpdBuffPct!),
        spdBuffTurns: Math.max(units[i].spdBuffTurns, teamTurns),
      };
      popups.push({ uid: units[i].uid, text: `SPD +${skill.teamSpdBuffPct}%`, kind: 'BUFF' });
    });
  }

  if (skill.teamCritBuffPct && skill.teamCritBuffPct > 0) {
    const chance = skill.teamCritChance ?? 1;
    if (chance >= 1 || Math.random() < chance) {
      aliveAllies.forEach((i) => {
        units[i] = {
          ...units[i],
          critBuffPct: Math.max(units[i].critBuffPct, skill.teamCritBuffPct!),
          critBuffTurns: Math.max(units[i].critBuffTurns, teamTurns),
        };
        popups.push({ uid: units[i].uid, text: `CRIT +${skill.teamCritBuffPct}%`, kind: 'BUFF' });
      });
    }
  }

  if (skill.teamShieldPct && skill.teamShieldPct > 0) {
    const casterMaxHp = units[actorIdx].maxHp;
    targetAllies.forEach((i) => {
      const amt = Math.round((casterMaxHp * skill.teamShieldPct!) / 100);
      units[i] = addShield(units[i], amt);
      popups.push({ uid: units[i].uid, text: `SHLD +${amt.toLocaleString()}`, kind: 'SHIELD' });
    });
  }

  if (skill.teamDmgCutPct && skill.teamDmgCutPct > 0) {
    aliveAllies.forEach((i) => {
      units[i] = {
        ...units[i],
        dmgCutPct: Math.max(units[i].dmgCutPct, skill.teamDmgCutPct!),
        dmgCutTurns: Math.max(units[i].dmgCutTurns, teamTurns),
      };
      popups.push({ uid: units[i].uid, text: `DMG -${skill.teamDmgCutPct}%`, kind: 'SHIELD' });
    });
  }

  if (skill.teamReflectPct && skill.teamReflectPct > 0) {
    aliveAllies.forEach((i) => {
      units[i] = {
        ...units[i],
        reflectPct: Math.max(units[i].reflectPct, skill.teamReflectPct!),
        reflectTurns: Math.max(units[i].reflectTurns, teamTurns),
      };
      popups.push({ uid: units[i].uid, text: `REFLECT ${skill.teamReflectPct}%`, kind: 'SHIELD' });
    });
  }

  if (skill.teamImmunityTurns && skill.teamImmunityTurns > 0) {
    aliveAllies.forEach((i) => {
      units[i] = {
        ...units[i],
        immunityTurns: Math.max(units[i].immunityTurns, skill.teamImmunityTurns!),
      };
      popups.push({ uid: units[i].uid, text: `IMMUNE ${skill.teamImmunityTurns}T`, kind: 'BUFF' });
    });
  }

  const effectiveTeamHealPct =
    skill.teamHealPct ?? (skill.explicitEffectsOnly && skill.target === 'TEAM_HEAL' ? skill.healPercent : undefined);
  if (effectiveTeamHealPct && effectiveTeamHealPct > 0) {
    aliveAllies.forEach((i) => {
      const amt = Math.max(1, Math.round((units[i].maxHp * effectiveTeamHealPct) / 100));
      const res = healUnit(units[i], amt);
      units[i] = res.next;
      if (res.healed > 0) {
        popups.push({ uid: units[i].uid, text: `+${res.healed.toLocaleString()} HP`, kind: 'HEAL' });
      }
    });
    logs.push(`✚ ${units[actorIdx].name} ฟื้นฟู HP ทั้งทีม ${effectiveTeamHealPct}%`);
  }

  if ((skill.lowestAllyHealPct || skill.lowestAllyRegenPct || skill.cleanseLowestAlly) && aliveAllies.length > 0) {
    const lowIdx = [...aliveAllies].sort((a, b) => units[a].hp / units[a].maxHp - units[b].hp / units[b].maxHp)[0];
    if (skill.lowestAllyHealPct && skill.lowestAllyHealPct > 0) {
      const amt = Math.max(1, Math.round((units[lowIdx].maxHp * skill.lowestAllyHealPct) / 100));
      const res = healUnit(units[lowIdx], amt);
      units[lowIdx] = res.next;
      if (res.healed > 0) {
        popups.push({ uid: units[lowIdx].uid, text: `+${res.healed.toLocaleString()} HP`, kind: 'HEAL' });
      }
      logs.push(`✚ ${units[actorIdx].name} ฟื้นฟู ${units[lowIdx].name} +${res.healed.toLocaleString()} HP`);
    }
    if (skill.lowestAllyRegenPct && skill.lowestAllyRegenPct > 0) {
      const rTurns = skill.regenTurns ?? 2;
      units[lowIdx] = {
        ...units[lowIdx],
        regenPct: Math.max(units[lowIdx].regenPct, skill.lowestAllyRegenPct),
        regenTurns: Math.max(units[lowIdx].regenTurns, rTurns),
      };
      popups.push({ uid: units[lowIdx].uid, text: `REGEN ${rTurns}T`, kind: 'HEAL' });
    }
    if (skill.cleanseLowestAlly && skill.cleanseLowestAlly > 0) {
      const cRes = cleanseTrackers(units[lowIdx], skill.cleanseLowestAlly, (u) => adapter.setDefDebuff(u, 0, 0));
      units[lowIdx] = cRes.next;
      if (cRes.removed > 0) {
        popups.push({ uid: units[lowIdx].uid, text: `CLEANSE x${cRes.removed}`, kind: 'BUFF' });
      }
    }
  }

  if (skill.teamRegenPct && skill.teamRegenPct > 0) {
    const rTurns = skill.regenTurns ?? 2;
    aliveAllies.forEach((i) => {
      units[i] = {
        ...units[i],
        regenPct: Math.max(units[i].regenPct, skill.teamRegenPct!),
        regenTurns: Math.max(units[i].regenTurns, rTurns),
      };
      popups.push({ uid: units[i].uid, text: `REGEN +${skill.teamRegenPct}%`, kind: 'HEAL' });
    });
  }

  if (skill.teamEnergyRegen && skill.teamEnergyRegen > 0) {
    const eTurns = skill.energyRegenTurns ?? 2;
    aliveAllies.forEach((i) => {
      units[i] = {
        ...units[i],
        energyRegenAmt: Math.max(units[i].energyRegenAmt, skill.teamEnergyRegen!),
        energyRegenTurns: Math.max(units[i].energyRegenTurns, eTurns),
      };
      popups.push({ uid: units[i].uid, text: `EN REGEN +${skill.teamEnergyRegen}`, kind: 'ENERGY' });
    });
  }

  if (skill.teamEnergyGain && skill.teamEnergyGain > 0) {
    aliveAllies.forEach((i) => {
      if (isUltimate && i === actorIdx) return;
      units[i] = { ...units[i], energy: Math.min(100, units[i].energy + skill.teamEnergyGain!) };
      popups.push({ uid: units[i].uid, text: `+${skill.teamEnergyGain} EN`, kind: 'ENERGY' });
    });
  }

  if (skill.randomAllyEnergyGain && skill.randomAllyEnergyGain > 0 && aliveAllies.length > 0) {
    const pool = aliveAllies.filter((i) => i !== actorIdx && units[i].energy < 100);
    const chosenPool = pool.length > 0 ? pool : aliveAllies;
    const pick = chosenPool[Math.floor(Math.random() * chosenPool.length)];
    units[pick] = { ...units[pick], energy: Math.min(100, units[pick].energy + skill.randomAllyEnergyGain) };
    popups.push({ uid: units[pick].uid, text: `+${skill.randomAllyEnergyGain} EN`, kind: 'ENERGY' });
  }

  if (skill.cleanseTeamDebuffs) {
    let totalRemoved = 0;
    aliveAllies.forEach((i) => {
      const cRes = cleanseTrackers(units[i], skill.cleanseTeamDebuffs!, (u) => adapter.setDefDebuff(u, 0, 0));
      units[i] = cRes.next;
      if (cRes.removed > 0) {
        totalRemoved += cRes.removed;
        popups.push({ uid: units[i].uid, text: 'CLEANSE', kind: 'BUFF' });
      }
    });
    if (totalRemoved > 0) {
      logs.push(`✧ ${units[actorIdx].name} ล้างดีบัฟให้ทีมรวม ${totalRemoved} สถานะ`);
    }
  }

  if (skill.refreshTeamBuffsTurns && skill.refreshTeamBuffsTurns > 0) {
    const add = skill.refreshTeamBuffsTurns;
    aliveAllies.forEach((i) => {
      let u = units[i];
      if (u.atkBuffTurns > 0) u = { ...u, atkBuffTurns: Math.min(5, u.atkBuffTurns + add) };
      if (u.defBuffTurns > 0) u = { ...u, defBuffTurns: Math.min(5, u.defBuffTurns + add) };
      if (u.spdBuffTurns > 0) u = { ...u, spdBuffTurns: Math.min(5, u.spdBuffTurns + add) };
      if (u.critBuffTurns > 0) u = { ...u, critBuffTurns: Math.min(5, u.critBuffTurns + add) };
      if (u.regenTurns > 0) u = { ...u, regenTurns: Math.min(5, u.regenTurns + add) };
      if (u.energyRegenTurns > 0) u = { ...u, energyRegenTurns: Math.min(5, u.energyRegenTurns + add) };
      if (u.immunityTurns > 0) u = { ...u, immunityTurns: Math.min(5, u.immunityTurns + add) };
      if (u.dmgCutTurns > 0) u = { ...u, dmgCutTurns: Math.min(5, u.dmgCutTurns + add) };
      if (u.reflectTurns > 0) u = { ...u, reflectTurns: Math.min(5, u.reflectTurns + add) };
      units[i] = u;
      popups.push({ uid: u.uid, text: `BUFF +${add}T`, kind: 'BUFF' });
    });
    logs.push(`🔥 ${units[actorIdx].name} รีเฟรชระยะเวลาบัฟทั้งหมดของทีม +${add} เทิร์น`);
  }

  if (skill.convertShieldToEnergy) {
    let totalShield = 0;
    aliveAllies.forEach((i) => {
      if (units[i].shieldHp > 0) {
        totalShield += units[i].shieldHp;
        units[i] = { ...units[i], shieldHp: 0, maxShieldHp: 0, gaugeGuard: false };
      }
    });
    if (totalShield > 0) {
      const avgMaxHp = aliveAllies.reduce((s, i) => s + units[i].maxHp, 0) / Math.max(1, aliveAllies.length);
      const gain = Math.min(40, Math.max(12, Math.round((totalShield / Math.max(1, avgMaxHp)) * 45)));
      aliveAllies.forEach((i) => {
        if (isUltimate && i === actorIdx) return;
        units[i] = { ...units[i], energy: Math.min(100, units[i].energy + gain) };
        popups.push({ uid: units[i].uid, text: `+${gain} EN`, kind: 'ENERGY' });
      });
      logs.push(`🍬 ${units[actorIdx].name} แปลงโล่คงเหลือเป็นเกจพลัง +${gain} ให้ทีม!`);
    }
  }

  if (isSupportAction && (skill.enemyAtkDownPct || skill.enemySpdDownPct || skill.enemyDefDownPct || skill.dispelEnemyBuffs)) {
    const aliveEnemies = getAliveEnemyIndices();
    aliveEnemies.forEach((ei) => {
      const res = applyHitDebuffsToTarget(units[ei], skill, adapter);
      units[ei] = res.next;
      if (res.tags.length > 0) {
        popups.push({ uid: units[ei].uid, text: res.tags.join(' '), kind: 'DEBUFF' });
      }
    });
  }

  if (skill.bonusApRefund && skill.bonusApRefund > 0) {
    bonusApDelta += skill.bonusApRefund;
    popups.push({ uid: actorUid, text: `+${skill.bonusApRefund} AP`, kind: 'ENERGY' });
    logs.push(`⚡ ${units[actorIdx].name} ฟื้นฟู AP +${skill.bonusApRefund} หน่วย`);
  }
  if (skill.bonusApAmount && skill.bonusApAmount > 0) {
    const chance = skill.bonusApChance ?? 1;
    if (chance >= 1 || Math.random() < chance) {
      bonusApDelta += skill.bonusApAmount;
      popups.push({ uid: actorUid, text: `BONUS +${skill.bonusApAmount} AP`, kind: 'ENERGY' });
      logs.push(`⚡ ${units[actorIdx].name} ได้รับ AP โบนัส +${skill.bonusApAmount} หน่วย`);
    }
  }

  if (skill.extraTurn && units[actorIdx].hp > 0) {
    extraTurnUid = actorUid;
    logs.push(`⚡ ${units[actorIdx].name} ACCEL MODE! ได้รับเทิร์นเพิ่มเติมทันที`);
  }

  if (skill.actionAdvanceAllyPct && skill.actionAdvanceAllyPct >= 100) {
    const others = aliveAllies.filter((i) => i !== actorIdx);
    const pickPool = others.length > 0 ? others : aliveAllies;
    const bestIdx = [...pickPool].sort((a, b) => units[b].atk - units[a].atk)[0];
    if (bestIdx !== undefined) {
      extraTurnUid = units[bestIdx].uid;
      popups.push({ uid: units[bestIdx].uid, text: 'ADVANCE 100%', kind: 'BUFF' });
      logs.push(`⏱ ${units[actorIdx].name} ดึงเทิร์น ${units[bestIdx].name} +100% ทันที!`);
    }
  }

  if (skill.actionAdvanceTeamPct && skill.actionAdvanceTeamPct > 0) {
    advanceTeamPct = skill.actionAdvanceTeamPct;
    logs.push(`⏱ ${units[actorIdx].name} CLOCK UP! เร่งลำดับเทิร์นทั้งทีม +${skill.actionAdvanceTeamPct}%`);
  }

  if (skill.idleDropBoost) {
    triggeredDropBoost = true;
    logs.push(`★ ${units[actorIdx].name} เปิดใช้งานโบนัสเพิ่มอัตราดรอปรางวัล!`);
  }

  return { units, logs, popups, bonusApDelta, extraTurnUid, advanceTeamPct, triggeredDropBoost };
}

export function decayExtendedTrackers<T extends UnitBuffTrackers>(unit: T): T {
  const nextAtkDebuffTurns = Math.max(0, unit.atkDebuffTurns - 1);
  const nextSpdDebuffTurns = Math.max(0, unit.spdDebuffTurns - 1);
  const nextVulnTurns = Math.max(0, unit.vulnTurns - 1);
  const nextReflectTurns = Math.max(0, unit.reflectTurns - 1);
  const nextDmgCutTurns = Math.max(0, unit.dmgCutTurns - 1);
  const nextHealBlockTurns = Math.max(0, unit.healBlockTurns - 1);
  const nextAccDebuffTurns = Math.max(0, unit.accDebuffTurns - 1);
  return {
    ...unit,
    burnTurns: Math.max(0, unit.burnTurns - 1),
    poisonTurns: Math.max(0, unit.poisonTurns - 1),
    bleedTurns: Math.max(0, unit.bleedTurns - 1),
    atkDebuffTurns: nextAtkDebuffTurns,
    atkDebuffPct: nextAtkDebuffTurns > 0 ? unit.atkDebuffPct : 0,
    spdDebuffTurns: nextSpdDebuffTurns,
    spdDebuffPct: nextSpdDebuffTurns > 0 ? unit.spdDebuffPct : 0,
    vulnTurns: nextVulnTurns,
    vulnPct: nextVulnTurns > 0 ? unit.vulnPct : 0,
    healBlockTurns: nextHealBlockTurns,
    healBlockPct: nextHealBlockTurns > 0 ? unit.healBlockPct : 0,
    accDebuffTurns: nextAccDebuffTurns,
    accDebuffPct: nextAccDebuffTurns > 0 ? unit.accDebuffPct : 0,
    freezeTurns: Math.max(0, unit.freezeTurns - 1),
    silenceTurns: Math.max(0, unit.silenceTurns - 1),
    tauntTurns: Math.max(0, unit.tauntTurns - 1),
    counterTurns: Math.max(0, unit.counterTurns - 1),
    reflectTurns: nextReflectTurns,
    reflectPct: nextReflectTurns > 0 ? unit.reflectPct : 0,
    dmgCutTurns: nextDmgCutTurns,
    dmgCutPct: nextDmgCutTurns > 0 ? unit.dmgCutPct : 0,
  };
}

export function reorderUidOrderAdvanceTeam<T extends BaseCombatUnit>(
  order: string[],
  afterIdx: number,
  units: T[],
  side: 'HERO' | 'ENEMY'
): string[] {
  if (afterIdx + 1 >= order.length) return order;
  const byUid = new Map(units.map((u) => [u.uid, u]));
  const head = order.slice(0, afterIdx + 1);
  const tail = order.slice(afterIdx + 1);
  const allies = tail.filter((uid) => {
    const live = byUid.get(uid);
    return live && live.hp > 0 && live.side === side;
  });
  const rest = tail.filter((uid) => {
    const live = byUid.get(uid);
    return !(live && live.hp > 0 && live.side === side);
  });
  return [...head, ...allies, ...rest];
}

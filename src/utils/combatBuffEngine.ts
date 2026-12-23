import { ActiveBuffBadgeData } from '../components/BuffIcon';
import { BUFF_MAP, BuffIconId, resolveRiderBuffProfile } from '../data/buffSystem';
import { CharacterDefinition, RiderFormMode, SkillDefinition } from '../types/game';

export const MAX_TEAM_AP = 5;
export const START_TEAM_AP = 3;

export function getActiveSkillApCost(skill?: SkillDefinition | null): number {
  if (!skill) return 1;
  if (typeof skill.apDelta === 'number' && skill.apDelta < 0) {
    return Math.max(1, Math.round(Math.abs(skill.apDelta)));
  }
  return 1;
}

export function getBasicSkillApGain(skill?: SkillDefinition | null): number {
  if (!skill) return 1;
  if (typeof skill.apDelta === 'number' && skill.apDelta > 0) {
    return Math.max(1, Math.round(skill.apDelta));
  }
  return 1;
}

export interface UnitBuffTrackers {
  shieldHp: number;
  maxShieldHp: number;
  regenPct: number;
  regenTurns: number;
  energyRegenAmt: number;
  energyRegenTurns: number;
  spdBuffPct: number;
  spdBuffTurns: number;
  critBuffPct: number;
  critBuffTurns: number;
  immunityTurns: number;
  reviveUsed: boolean;
  // Extended compendium mechanics
  burnTurns: number;
  atkDebuffPct: number;
  atkDebuffTurns: number;
  spdDebuffPct: number;
  spdDebuffTurns: number;
  vulnPct: number;
  vulnTurns: number;
  silenceTurns: number;
  tauntTurns: number;
  counterTurns: number;
  reflectPct: number;
  reflectTurns: number;
  dmgCutPct: number;
  dmgCutTurns: number;
  gaugeGuard: boolean;
  extraLife: boolean;
  stackCount: number;
  // Extended enemy 6-System debuff & passive trackers
  poisonTurns: number;
  bleedTurns: number;
  healBlockPct: number;
  healBlockTurns: number;
  accDebuffPct: number;
  accDebuffTurns: number;
  freezeTurns: number;
  enemyPowerStacks: number;
  lowHpTriggered: boolean;
  clockResetTriggered: boolean;
  antiHackBlockUsed: boolean;
  revivePctOverride?: number;
}

export const INITIAL_BUFF_TRACKERS: UnitBuffTrackers = {
  shieldHp: 0,
  maxShieldHp: 0,
  regenPct: 0,
  regenTurns: 0,
  energyRegenAmt: 0,
  energyRegenTurns: 0,
  spdBuffPct: 0,
  spdBuffTurns: 0,
  critBuffPct: 0,
  critBuffTurns: 0,
  immunityTurns: 0,
  reviveUsed: false,
  burnTurns: 0,
  atkDebuffPct: 0,
  atkDebuffTurns: 0,
  spdDebuffPct: 0,
  spdDebuffTurns: 0,
  vulnPct: 0,
  vulnTurns: 0,
  silenceTurns: 0,
  tauntTurns: 0,
  counterTurns: 0,
  reflectPct: 0,
  reflectTurns: 0,
  dmgCutPct: 0,
  dmgCutTurns: 0,
  gaugeGuard: false,
  extraLife: false,
  stackCount: 0,
  poisonTurns: 0,
  bleedTurns: 0,
  healBlockPct: 0,
  healBlockTurns: 0,
  accDebuffPct: 0,
  accDebuffTurns: 0,
  freezeTurns: 0,
  enemyPowerStacks: 0,
  lowHpTriggered: false,
  clockResetTriggered: false,
  antiHackBlockUsed: false,
};

export function getEffectiveUnitSpd(
  unit: Pick<UnitBuffTrackers, 'spdBuffPct' | 'spdBuffTurns' | 'spdDebuffPct' | 'spdDebuffTurns'> & { spd: number }
): number {
  const up = unit.spdBuffTurns > 0 ? unit.spdBuffPct : 0;
  const down = unit.spdDebuffTurns > 0 ? unit.spdDebuffPct : 0;
  return Math.max(10, Math.round(unit.spd * Math.max(0.35, 1 + (up - down) / 100)));
}

export function countUnitDebuffs(
  unit: Pick<
    UnitBuffTrackers,
    | 'burnTurns'
    | 'atkDebuffTurns'
    | 'spdDebuffTurns'
    | 'vulnTurns'
    | 'silenceTurns'
    | 'poisonTurns'
    | 'bleedTurns'
    | 'healBlockTurns'
    | 'accDebuffTurns'
    | 'freezeTurns'
  > & { defDebuffTurns: number }
): number {
  let count = 0;
  if (unit.defDebuffTurns > 0) count++;
  if (unit.burnTurns > 0) count++;
  if (unit.poisonTurns > 0) count++;
  if (unit.bleedTurns > 0) count++;
  if (unit.atkDebuffTurns > 0) count++;
  if (unit.spdDebuffTurns > 0) count++;
  if (unit.vulnTurns > 0) count++;
  if (unit.silenceTurns > 0) count++;
  if (unit.healBlockTurns > 0) count++;
  if (unit.accDebuffTurns > 0) count++;
  if (unit.freezeTurns > 0) count++;
  return count;
}

export function cleanseTrackers<
  T extends UnitBuffTrackers & { defDebuffTurns: number }
>(
  unit: T,
  maxCount: number | 'ALL',
  clearDefDebuff: (u: T) => T
): { next: T; removed: number } {
  const limit = maxCount === 'ALL' ? 99 : Math.max(0, maxCount);
  let removed = 0;
  let next: T = { ...unit };

  if (removed < limit && next.silenceTurns > 0) {
    next.silenceTurns = 0;
    removed++;
  }
  if (removed < limit && next.burnTurns > 0) {
    next.burnTurns = 0;
    removed++;
  }
  if (removed < limit && next.defDebuffTurns > 0) {
    next = clearDefDebuff(next);
    removed++;
  }
  if (removed < limit && next.vulnTurns > 0) {
    next.vulnPct = 0;
    next.vulnTurns = 0;
    removed++;
  }
  if (removed < limit && next.atkDebuffTurns > 0) {
    next.atkDebuffPct = 0;
    next.atkDebuffTurns = 0;
    removed++;
  }
  if (removed < limit && next.spdDebuffTurns > 0) {
    next.spdDebuffPct = 0;
    next.spdDebuffTurns = 0;
    removed++;
  }
  if (removed < limit && next.freezeTurns > 0) {
    next.freezeTurns = 0;
    removed++;
  }
  if (removed < limit && next.poisonTurns > 0) {
    next.poisonTurns = 0;
    removed++;
  }
  if (removed < limit && next.bleedTurns > 0) {
    next.bleedTurns = 0;
    removed++;
  }
  if (removed < limit && next.healBlockTurns > 0) {
    next.healBlockPct = 0;
    next.healBlockTurns = 0;
    removed++;
  }
  if (removed < limit && next.accDebuffTurns > 0) {
    next.accDebuffPct = 0;
    next.accDebuffTurns = 0;
    removed++;
  }

  return { next, removed };
}

export function dispelTrackers<
  T extends UnitBuffTrackers & { atkBuffTurns: number; defBuffTurns: number; invincibleTurns: number }
>(
  unit: T,
  maxCount: number | 'ALL',
  clearAtkBuff: (u: T) => T,
  clearDefBuff: (u: T) => T
): { next: T; removed: number } {
  const limit = maxCount === 'ALL' ? 99 : Math.max(0, maxCount);
  let removed = 0;
  let next: T = { ...unit };

  if (removed < limit && next.invincibleTurns > 0) {
    next.invincibleTurns = 0;
    removed++;
  }
  if (removed < limit && next.shieldHp > 0) {
    next.shieldHp = 0;
    next.maxShieldHp = 0;
    next.gaugeGuard = false;
    removed++;
  }
  if (removed < limit && next.atkBuffTurns > 0) {
    next = clearAtkBuff(next);
    removed++;
  }
  if (removed < limit && next.defBuffTurns > 0) {
    next = clearDefBuff(next);
    removed++;
  }
  if (removed < limit && next.spdBuffTurns > 0) {
    next.spdBuffPct = 0;
    next.spdBuffTurns = 0;
    removed++;
  }
  if (removed < limit && next.critBuffTurns > 0) {
    next.critBuffPct = 0;
    next.critBuffTurns = 0;
    removed++;
  }
  if (removed < limit && next.dmgCutTurns > 0) {
    next.dmgCutPct = 0;
    next.dmgCutTurns = 0;
    removed++;
  }
  if (removed < limit && next.reflectTurns > 0) {
    next.reflectPct = 0;
    next.reflectTurns = 0;
    removed++;
  }
  if (removed < limit && next.tauntTurns > 0) {
    next.tauntTurns = 0;
    removed++;
  }
  if (removed < limit && next.counterTurns > 0) {
    next.counterTurns = 0;
    removed++;
  }
  if (removed < limit && next.regenTurns > 0) {
    next.regenPct = 0;
    next.regenTurns = 0;
    removed++;
  }
  if (removed < limit && next.immunityTurns > 0) {
    next.immunityTurns = 0;
    removed++;
  }

  return { next, removed };
}

export function resolveBonusDropPct(
  heroes: Array<{ alive?: boolean; charDef?: CharacterDefinition; formMode?: RiderFormMode }>,
  dropBoostUltUsed: boolean
): number {
  let pct = 0;
  heroes.forEach((h) => {
    if (h.alive === false || !h.charDef) return;
    const profile = resolveRiderBuffProfile(h.charDef, h.formMode || 'BASE');
    if (profile.passive === 'RIDER_LUCK') pct += 15;
  });
  if (dropBoostUltUsed) pct += 15;
  return Math.min(60, pct);
}

export interface TeamAuraSummary {
  atkPct: number;
  defPct: number;
  dmgReductionPct: number;
  spdPct: number;
  critPct: number;
  critDmgPct: number;
  regenPct: number;
  auraIds: BuffIconId[];
}

export function computeTeamAuraSummary(
  aliveHeroes: Array<{ charDef?: CharacterDefinition; formMode?: RiderFormMode }>
): TeamAuraSummary {
  const seen = new Set<BuffIconId>();
  let atkPct = 0;
  let defPct = 0;
  let dmgReductionPct = 0;
  let spdPct = 0;
  let critPct = 0;
  let critDmgPct = 0;
  let regenPct = 0;

  aliveHeroes.forEach((h) => {
    if (!h.charDef) return;
    const { aura } = resolveRiderBuffProfile(h.charDef, h.formMode || 'BASE');
    if (seen.has(aura)) return;
    seen.add(aura);

    if (aura === 'RIDER_FIELD') atkPct += 12;
    else if (aura === 'DEFENSIVE_WARD') {
      defPct += 14;
      dmgReductionPct += 8;
    } else if (aura === 'ACCEL_AURA') {
      spdPct += 12;
      critPct += 5;
    } else if (aura === 'BLAZE_AURA') {
      atkPct += 10;
      critDmgPct += 15;
    } else if (aura === 'RECOVERY_AURA') {
      regenPct += 4;
    }
  });

  return {
    atkPct,
    defPct,
    dmgReductionPct,
    spdPct,
    critPct,
    critDmgPct,
    regenPct,
    auraIds: Array.from(seen),
  };
}

export function applyShieldDamageAbsorption(
  shieldHp: number,
  incomingDmg: number
): { absorbed: number; remainingDmg: number; nextShieldHp: number } {
  if (shieldHp <= 0) {
    return { absorbed: 0, remainingDmg: incomingDmg, nextShieldHp: 0 };
  }
  const absorbed = Math.min(shieldHp, incomingDmg);
  return {
    absorbed,
    remainingDmg: Math.max(0, incomingDmg - absorbed),
    nextShieldHp: Math.max(0, shieldHp - absorbed),
  };
}

export function buildUnitActiveBuffBadges(params: {
  charDef?: CharacterDefinition;
  formMode?: RiderFormMode;
  atkBuffPct: number;
  atkBuffTurns: number;
  defBuffPct: number;
  defBuffTurns: number;
  spdBuffPct: number;
  spdBuffTurns: number;
  critBuffPct: number;
  critBuffTurns: number;
  shieldHp: number;
  regenPct: number;
  regenTurns: number;
  energyRegenAmt: number;
  energyRegenTurns: number;
  immunityTurns: number;
  invincibleTurns: number;
  reviveUsed: boolean;
  teamAuraIds?: BuffIconId[];
  // Optional extended mechanics
  dmgCutPct?: number;
  dmgCutTurns?: number;
  reflectPct?: number;
  reflectTurns?: number;
  tauntTurns?: number;
  counterTurns?: number;
  gaugeGuard?: boolean;
  extraLife?: boolean;
  stackCount?: number;
}): ActiveBuffBadgeData[] {
  const badges: ActiveBuffBadgeData[] = [];

  if (params.invincibleTurns > 0) {
    badges.push({
      id: 'RIDER_AEGIS',
      valueText: 'อมตะ MUTEKI (0 DMG)',
      turnsText: `${params.invincibleTurns} เทิร์น`,
      compactCount: String(params.invincibleTurns),
      sourceLabel: 'Ultimate Guard',
    });
  }
  if ((params.dmgCutTurns ?? 0) > 0 && (params.dmgCutPct ?? 0) > 0) {
    badges.push({
      id: 'RIDER_AEGIS',
      valueText: `ลดดาเมจที่ได้รับ ${params.dmgCutPct}%`,
      turnsText: `${params.dmgCutTurns} เทิร์น`,
      compactCount: String(params.dmgCutTurns),
      sourceLabel: 'Rider Aegis',
    });
  }
  if (params.shieldHp > 0) {
    badges.push({
      id: params.gaugeGuard ? 'GAUGE_GUARD' : 'RIDER_SHIELD',
      valueText: params.gaugeGuard
        ? `Gauge Guard ดูดซับ ${params.shieldHp.toLocaleString()} HP (+10 EN เมื่อรับดาเมจ)`
        : `โล่ดูดซับดาเมจ ${params.shieldHp.toLocaleString()} HP`,
      turnsText: 'SHIELD',
      sourceLabel: params.gaugeGuard ? 'Gauge Guard' : 'Shield / Barrier',
    });
  }
  if ((params.reflectTurns ?? 0) > 0 && (params.reflectPct ?? 0) > 0) {
    badges.push({
      id: 'ENERGY_BARRIER',
      valueText: `สะท้อนความเสียหาย ${params.reflectPct}%`,
      turnsText: `${params.reflectTurns} เทิร์น`,
      compactCount: String(params.reflectTurns),
      sourceLabel: 'Reflect Barrier',
    });
  }
  if ((params.tauntTurns ?? 0) > 0) {
    badges.push({
      id: 'DEFENSIVE_WARD',
      valueText: 'ดึงเป้าศัตรู (Taunt)',
      turnsText: `${params.tauntTurns} เทิร์น`,
      compactCount: String(params.tauntTurns),
      sourceLabel: 'Taunt',
    });
  }
  if ((params.counterTurns ?? 0) > 0) {
    badges.push({
      id: 'RIDER_COUNTER',
      valueText: 'สวนกลับทันที 100% เมื่อถูกโจมตี',
      turnsText: `${params.counterTurns} เทิร์น`,
      compactCount: String(params.counterTurns),
      sourceLabel: 'Counter Stance',
    });
  }
  if (params.extraLife) {
    badges.push({
      id: 'FINAL_FORM_REVIVE',
      valueText: 'Extra Life กันตาย 1 ครั้ง (คืนชีพ 40% HP)',
      turnsText: 'READY',
      sourceLabel: 'Extra Life',
    });
  }
  if ((params.stackCount ?? 0) > 0) {
    badges.push({
      id: 'RIDER_POWER_UP',
      valueText: `ไพ่สะสม ${params.stackCount}/4 (Ult +${(params.stackCount ?? 0) * 10}%)`,
      turnsText: `x${params.stackCount}`,
      compactCount: String(params.stackCount),
      sourceLabel: 'Card Stack',
    });
  }
  if (params.atkBuffTurns > 0) {
    badges.push({
      id: 'ATK_UP',
      valueText: `ATK +${params.atkBuffPct}%`,
      turnsText: `${params.atkBuffTurns} เทิร์น`,
      compactCount: String(params.atkBuffTurns),
      sourceLabel: 'Stat Buff',
    });
  }
  if (params.defBuffTurns > 0) {
    badges.push({
      id: 'DEF_UP',
      valueText: `DEF +${params.defBuffPct}%`,
      turnsText: `${params.defBuffTurns} เทิร์น`,
      compactCount: String(params.defBuffTurns),
      sourceLabel: 'Stat Buff',
    });
  }
  if (params.spdBuffTurns > 0) {
    badges.push({
      id: 'SPEED_UP',
      valueText: `SPD +${params.spdBuffPct}%`,
      turnsText: `${params.spdBuffTurns} เทิร์น`,
      compactCount: String(params.spdBuffTurns),
      sourceLabel: 'Stat Buff',
    });
  }
  if (params.critBuffTurns > 0) {
    badges.push({
      id: 'CRIT_UP',
      valueText: `CRIT Rate +${params.critBuffPct}%`,
      turnsText: `${params.critBuffTurns} เทิร์น`,
      compactCount: String(params.critBuffTurns),
      sourceLabel: 'Stat Buff',
    });
  }
  if (params.regenTurns > 0) {
    badges.push({
      id: 'HP_REGEN',
      valueText: `ฟื้นฟู +${params.regenPct}% Max HP ต่อเทิร์น`,
      turnsText: `${params.regenTurns} เทิร์น`,
      compactCount: String(params.regenTurns),
      sourceLabel: 'Regen / HoT',
    });
  }
  if (params.energyRegenTurns > 0) {
    badges.push({
      id: 'ENERGY_REGEN',
      valueText: `ชาร์จ +${params.energyRegenAmt} Energy ต่อเทิร์น`,
      turnsText: `${params.energyRegenTurns} เทิร์น`,
      compactCount: String(params.energyRegenTurns),
      sourceLabel: 'Regen / HoT',
    });
  }
  if (params.immunityTurns > 0) {
    badges.push({
      id: 'DEBUFF_IMMUNITY',
      valueText: 'กันดีบัฟลด DEF และสถานะผิดปกติทั้งหมด',
      turnsText: `${params.immunityTurns} เทิร์น`,
      compactCount: String(params.immunityTurns),
      sourceLabel: 'Cleanse / Immunity',
    });
  }

  // Team Auras affecting this Rider (own Aura first, then allies' Auras)
  const auraSet = new Set<BuffIconId>();
  if (params.charDef) {
    const profile = resolveRiderBuffProfile(params.charDef, params.formMode || 'BASE');
    auraSet.add(profile.aura);
  }
  (params.teamAuraIds || []).forEach((aId) => auraSet.add(aId));
  auraSet.forEach((aId) => {
    const def = BUFF_MAP[aId];
    badges.push({
      id: aId,
      valueText: def.combatEffect,
      turnsText: 'AURA',
      sourceLabel: 'Team Aura',
    });
  });

  if (params.charDef) {
    const profile = resolveRiderBuffProfile(params.charDef, params.formMode || 'BASE');
    const pDef = BUFF_MAP[profile.passive];
    const isSpent = profile.passive === 'FINAL_FORM_REVIVE' && params.reviveUsed;
    badges.push({
      id: profile.passive,
      valueText: isSpent ? 'ใช้สิทธิ์คืนชีพไปแล้วในฉากนี้' : pDef.combatEffect,
      turnsText: isSpent ? 'USED' : 'PASSIVE',
      sourceLabel: 'Passive Buff',
    });
  }

  return badges;
}

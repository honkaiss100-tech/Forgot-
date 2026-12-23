import { ElementType, EnemyDefinition } from '../types/game';
import type { BuffIconId } from './buffSystem';

export type EnemySpriteKey = NonNullable<EnemyDefinition['spriteId']>;

export type EnemySkillTarget =
  | 'SINGLE'
  | 'LOWEST_HP_HERO'
  | 'HIGHEST_ATK_HERO'
  | 'TWO'
  | 'ALL'
  | 'SELF'
  | 'ALL_ALLIES';

export type EnemyDebuffKind =
  | 'ATK_DOWN'
  | 'DEF_DOWN'
  | 'SPD_DOWN'
  | 'ACC_DOWN'
  | 'BLEED'
  | 'POISON'
  | 'BURN'
  | 'HEAL_BLOCK'
  | 'MARK_VULN'
  | 'FREEZE'
  | 'GAUGE_DRAIN'
  | 'SILENCE_BUFF';

export interface EnemyDebuffApply {
  kind: EnemyDebuffKind;
  valuePct?: number; // % stat reduction, vuln %, or gauge drain amt
  turns: number; // duration in turns (0 for instant GAUGE_DRAIN)
  chancePct?: number; // default 100
  labelTh: string;
}

export interface EnemyBuffApply {
  buffId: BuffIconId;
  target: 'SELF' | 'ALL_ALLIES';
  valuePct?: number; // % stat boost, shield % maxHp, heal % maxHp, reflect %
  turns: number;
  labelTh: string;
}

export interface EnemySkillSpec {
  slot: 'BASIC' | 'ACTIVE' | 'ULTIMATE';
  name: string;
  target: EnemySkillTarget;
  multiplier: number; // 1.0 = 100% ATK (0 = pure utility/buff skill)
  hits?: number; // multi-hit visual & hit count label (total dmg = multiplier)
  cooldownTurns?: number; // ACTIVE cooldown (default 2)
  ignoreDefPct?: number;
  ignoreShieldPct?: number;
  ignoreDodge?: boolean;
  lifestealPct?: number;
  healSelfPct?: number; // % Max HP
  selfShieldPct?: number; // % Max HP
  selfReflectPct?: number; // % damage reflected
  selfReflectTurns?: number;
  bonusVsLowHp?: { thresholdPct: number; bonusPct: number };
  bonusVsElement?: { element: ElementType; bonusPct: number };
  bonusIfPoisonedPct?: number;
  bonusPerHeroDebuffPct?: number;
  alwaysCritIfTargetDebuffed?: boolean;
  selfActionAdvance?: boolean;
  teamActionAdvance?: boolean;
  pauseHeroesTurns?: number;
  cleanseSelf?: boolean;
  dispelTargetBuffs?: number | 'ALL';
  stealBuffsToShield?: boolean;
  debuffs?: EnemyDebuffApply[];
  allyBuffs?: EnemyBuffApply[];
  descTh: string;
}

export interface EnemyPassiveSpec {
  name: string;
  profileBuffs: BuffIconId[];
  descTh: string;
  // Quantitative combat flags
  stackAtkPerAliveAllyPct?: number;
  dodgePct?: number;
  atkUpOnKill?: { pct: number; turns: number };
  accelAuraSpdPct?: number;
  fullRecoveryRevivePct?: number; // revive once at X% HP
  deathAtkUpAllies?: { pct: number; turns: number };
  cutHeroHealPct?: number; // cuts hero heal & Recovery Aura while alive
  dmgCutPct?: number; // Iron Body / Rider Field
  powerUpAtkPct?: number;
  defensiveWardPct?: number;
  lowHpTrigger?: { thresholdPct: number; atkPct: number; atkTurns: number; shieldPct: number };
  startShieldPct?: number;
  startGaugeGuard?: boolean;
  startEnergyRegen?: number;
  bonusDmgVsDebuffedPct?: number;
  blazeAuraAtkPct?: number;
  hpRegenPct?: number;
  antiHackOnce?: boolean; // blocks 1st debuff or dispel
  debuffImmunity?: boolean;
  extraLifeRevivePct?: number;
  clockReset?: { thresholdPct: number; healPct: number };
  stackPowerPerTurn?: { atkPct: number; maxStacks: number };
  systemRestore?: { healPct: number; cleanseCount: number };
  counterChancePct?: number;
  counterMult?: number;
  startReflectPct?: number;
  startReflectTurns?: number;
}

export interface EnemyKitDefinition {
  spriteId: EnemySpriteKey;
  displayName: string;
  tier: 'NORMAL' | 'MINI_BOSS' | 'FINAL_BOSS' | 'MYTHIC_BOSS';
  element: ElementType;
  basic: EnemySkillSpec;
  active?: EnemySkillSpec;
  ultimate?: EnemySkillSpec;
  passive: EnemyPassiveSpec;
}

export const ENEMY_KITS: Record<EnemySpriteKey, EnemyKitDefinition> = {
  // =========================================================================
  // กลุ่มที่ 1: มอนสเตอร์ทั่วไป (10 ตัว)
  // =========================================================================
  'shocker-combatman': {
    spriteId: 'shocker-combatman',
    displayName: 'Shocker Combatman',
    tier: 'NORMAL',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Shocker Strike',
      target: 'SINGLE',
      multiplier: 0.85,
      descTh: 'โจมตีเดี่ยว 85% ATK',
    },
    passive: {
      name: 'Pack Tactics',
      profileBuffs: ['ATK_UP'],
      stackAtkPerAliveAllyPct: 8,
      descTh: 'ATK Up ซ้อน +8% ตามจำนวนพวกพ้องที่มีชีวิตอยู่ในสนาม',
    },
  },
  'shocker-combatman-variant': {
    spriteId: 'shocker-combatman-variant',
    displayName: 'Shocker Combatman (Variant)',
    tier: 'NORMAL',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Shadow Slash',
      target: 'SINGLE',
      multiplier: 0.9,
      debuffs: [{ kind: 'BLEED', turns: 1, labelTh: 'เลือดไหล 1 เทิร์น' }],
      descTh: 'โจมตีเดี่ยว 90% ATK + ทำให้เลือดไหล 1 เทิร์น',
    },
    passive: {
      name: 'Fleet Footwork',
      profileBuffs: ['SPEED_UP'],
      dodgePct: 12,
      accelAuraSpdPct: 6,
      descTh: 'Speed Up เร่งจังหวะ (+6% SPD) และโอกาสหลบหลีก 12%',
    },
  },
  'gurongi-monster': {
    spriteId: 'gurongi-monster',
    displayName: 'Gurongi Monster',
    tier: 'NORMAL',
    element: 'Fire',
    basic: {
      slot: 'BASIC',
      name: 'Gegeru Claw',
      target: 'SINGLE',
      multiplier: 1.0,
      bonusVsLowHp: { thresholdPct: 50, bonusPct: 25 },
      descTh: 'โจมตีเดี่ยว 100% ATK (แรงขึ้น +25% เมื่อเป้าหมาย HP < 50%)',
    },
    passive: {
      name: 'Hunter Frenzy',
      profileBuffs: ['ATK_UP'],
      atkUpOnKill: { pct: 25, turns: 2 },
      descTh: 'ได้รับ ATK Up (+25% · 2 เทิร์น) เมื่อกำจัดเป้าหมายได้',
    },
  },
  'worm-monster': {
    spriteId: 'worm-monster',
    displayName: 'Worm Monster',
    tier: 'NORMAL',
    element: 'Wind',
    basic: {
      slot: 'BASIC',
      name: 'Clock Sting',
      target: 'SINGLE',
      multiplier: 0.95,
      ignoreDodge: true,
      descTh: 'โจมตีเดี่ยว 95% ATK (ไม่สนหลบหลีก)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Clock Up Rush',
      target: 'SELF',
      multiplier: 0,
      cooldownTurns: 2,
      selfActionAdvance: true,
      allyBuffs: [{ buffId: 'SPEED_UP', target: 'SELF', valuePct: 20, turns: 2, labelTh: 'SPD +20% (2 เทิร์น)' }],
      descTh: 'เร่ง Action Order ของตัวเองขึ้นมาแถวหน้าทันที + Speed Up (2 เทิร์น)',
    },
    passive: {
      name: 'Accel Aura',
      profileBuffs: ['ACCEL_AURA'],
      accelAuraSpdPct: 10,
      descTh: 'Accel Aura เพิ่ม SPD +10% ให้ฝั่งศัตรูทั้งสนาม',
    },
  },
  'orphnoch-monster': {
    spriteId: 'orphnoch-monster',
    displayName: 'Orphnoch Monster',
    tier: 'NORMAL',
    element: 'Earth',
    basic: {
      slot: 'BASIC',
      name: 'Ash Lance',
      target: 'SINGLE',
      multiplier: 0.95,
      debuffs: [{ kind: 'DEF_DOWN', valuePct: 18, turns: 2, labelTh: 'ลด DEF -18% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 95% ATK + ลด DEF 18% (2 เทิร์น)',
    },
    passive: {
      name: 'Ashen Rebirth',
      profileBuffs: ['FULL_RECOVERY'],
      fullRecoveryRevivePct: 15,
      descTh: 'Full Recovery ฟื้นคืน HP 15% ครั้งแรกที่ HP หมด',
    },
  },
  'jyamato-monster': {
    spriteId: 'jyamato-monster',
    displayName: 'Jyamato Monster',
    tier: 'NORMAL',
    element: 'Earth',
    basic: {
      slot: 'BASIC',
      name: 'Thorn Lash',
      target: 'SINGLE',
      multiplier: 0.9,
      debuffs: [{ kind: 'SPD_DOWN', valuePct: 18, turns: 2, labelTh: 'ลด SPD -18% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 90% ATK + ลด SPD 18% (2 เทิร์น)',
    },
    passive: {
      name: 'Spore Legacy',
      profileBuffs: ['ATK_UP'],
      deathAtkUpAllies: { pct: 20, turns: 2 },
      descTh: 'เมื่อพ่ายแพ้มอบ ATK Up (+20% · 2 เทิร์น) ให้พวกพ้องที่ยังรอด',
    },
  },
  'deadman-monster': {
    spriteId: 'deadman-monster',
    displayName: 'Deadman Monster',
    tier: 'NORMAL',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Vistamp Hex',
      target: 'SINGLE',
      multiplier: 0.95,
      debuffs: [{ kind: 'HEAL_BLOCK', valuePct: 50, turns: 2, labelTh: 'ลดฮีล -50% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 95% ATK + ลดประสิทธิภาพการฮีล 50% (2 เทิร์น)',
    },
    passive: {
      name: 'Corrupt Aura',
      profileBuffs: ['RECOVERY_AURA'],
      cutHeroHealPct: 35,
      descTh: 'ตัด/ลดผล Heal และ Recovery Aura ของทีมผู้เล่น 35% ขณะมีชีวิตอยู่',
    },
  },
  'smash-monster': {
    spriteId: 'smash-monster',
    displayName: 'Smash Monster',
    tier: 'NORMAL',
    element: 'Earth',
    basic: {
      slot: 'BASIC',
      name: 'Nebula Slam',
      target: 'SINGLE',
      multiplier: 1.05,
      descTh: 'โจมตีเดี่ยวหนัก 105% ATK',
    },
    passive: {
      name: 'Iron Body',
      profileBuffs: ['IRON_BODY'],
      dmgCutPct: 15,
      descTh: 'Iron Body ลดความเสียหายที่ได้รับทั้งหมด 15%',
    },
  },
  'dopant-monster': {
    spriteId: 'dopant-monster',
    displayName: 'Dopant Monster',
    tier: 'NORMAL',
    element: 'Psychic',
    basic: {
      slot: 'BASIC',
      name: 'Memory Glare',
      target: 'SINGLE',
      multiplier: 1.0,
      debuffs: [{ kind: 'ACC_DOWN', valuePct: 22, turns: 2, labelTh: 'ลดแม่นยำ -22% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 100% ATK + ลดแม่นยำ 22% (2 เทิร์น)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Memory Burst',
      target: 'TWO',
      multiplier: 1.4,
      cooldownTurns: 2,
      descTh: 'โจมตี 2 เป้าหมายรวม 140% ATK',
    },
    passive: {
      name: 'Rider Power Up',
      profileBuffs: ['RIDER_POWER_UP'],
      powerUpAtkPct: 10,
      descTh: 'Rider Power Up เสริมพลังโจมตี +10% และเร่งเกจสกิล',
    },
  },
  'ghost-cloak-monster': {
    spriteId: 'ghost-cloak-monster',
    displayName: 'Ghost / Cloak Monster',
    tier: 'NORMAL',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Spectral Drain',
      target: 'SINGLE',
      multiplier: 0.95,
      lifestealPct: 25,
      descTh: 'โจมตีเดี่ยว 95% ATK + ดูดเลือด 25% ของความเสียหาย',
    },
    passive: {
      name: 'Rider Field',
      profileBuffs: ['RIDER_FIELD'],
      dmgCutPct: 14,
      descTh: 'Rider Field แผ่ม่านพลังต้านทานความเสียหาย 14%',
    },
  },

  // =========================================================================
  // กลุ่มที่ 2: มินิบอส (5 ตัว)
  // =========================================================================
  'shadow-moon': {
    spriteId: 'shadow-moon',
    displayName: 'Shadow Moon',
    tier: 'MINI_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Shadow Slash',
      target: 'SINGLE',
      multiplier: 1.05,
      ignoreDefPct: 20,
      descTh: 'โจมตีเดี่ยว 105% ATK (เจาะ DEF 20%)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Shadow Flash',
      target: 'ALL',
      multiplier: 1.65,
      cooldownTurns: 2,
      debuffs: [{ kind: 'DEF_DOWN', valuePct: 22, turns: 2, labelTh: 'ลด DEF -22% (2 เทิร์น)' }],
      descTh: 'โจมตีหมู่ 165% ATK + ลด DEF 22% นาน 2 เทิร์น',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Satan Saber Burst',
      target: 'SINGLE',
      multiplier: 3.1,
      selfShieldPct: 22,
      allyBuffs: [{ buffId: 'RIDER_SHIELD', target: 'SELF', valuePct: 22, turns: 2, labelTh: 'Rider Shield 22% HP' }],
      descTh: 'โจมตีเดี่ยว 310% ATK + กาง Rider Shield 22% Max HP',
    },
    passive: {
      name: 'Eclipse Bastion',
      profileBuffs: ['RIDER_SHIELD', 'ATK_UP'],
      lowHpTrigger: { thresholdPct: 50, atkPct: 25, atkTurns: 2, shieldPct: 16 },
      descTh: 'เมื่อ HP < 50% ได้รับ Rider Shield (16% HP) และ ATK Up (+25% · 2 เทิร์น) 1 ครั้ง',
    },
  },
  'greeed-boss': {
    spriteId: 'greeed-boss',
    displayName: 'Greeed / Monster Boss',
    tier: 'MINI_BOSS',
    element: 'Wind',
    basic: {
      slot: 'BASIC',
      name: 'Medal Ripper',
      target: 'SINGLE',
      multiplier: 1.0,
      debuffs: [{ kind: 'GAUGE_DRAIN', valuePct: 8, turns: 0, labelTh: 'ลดเกจ -8 EN' }],
      descTh: 'โจมตีเดี่ยว 100% ATK + ลดเกจ Energy 8 หน่วย',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Cell Burst',
      target: 'ALL',
      multiplier: 1.5,
      cooldownTurns: 2,
      dispelTargetBuffs: 1,
      descTh: 'โจมตีหมู่ 150% ATK + ล้างบัฟเป้าหมาย 1 อย่าง',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Core Tornado',
      target: 'SINGLE',
      multiplier: 2.9,
      hits: 3,
      descTh: 'โจมตี 3 ฮิต รวม 290% ATK',
    },
    passive: {
      name: 'Desire Core',
      profileBuffs: ['GAUGE_GUARD', 'ENERGY_REGEN'],
      startShieldPct: 15,
      startGaugeGuard: true,
      startEnergyRegen: 10,
      descTh: 'เริ่มฉากพร้อม Gauge Guard (โล่ 15% HP) และ Energy/Gauge Regen (+10 EN/เทิร์น)',
    },
  },
  'kamen-rider-horobi': {
    spriteId: 'kamen-rider-horobi',
    displayName: 'Kamen Rider Horobi',
    tier: 'MINI_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Sting Shot',
      target: 'SINGLE',
      multiplier: 1.0,
      debuffs: [{ kind: 'POISON', turns: 1, labelTh: 'ติดพิษ 1 เทิร์น' }],
      descTh: 'โจมตีเดี่ยว 100% ATK + ติดพิษ 1 เทิร์น',
    },
    active: {
      slot: 'ACTIVE',
      name: "Ark's Will",
      target: 'ALL_ALLIES',
      multiplier: 0,
      cooldownTurns: 2,
      teamActionAdvance: true,
      allyBuffs: [{ buffId: 'ATK_UP', target: 'ALL_ALLIES', valuePct: 22, turns: 2, labelTh: 'ATK Up +22% (2 เทิร์น)' }],
      descTh: 'บัฟ ATK Up (+22% · 2 เทิร์น) ให้พวกพ้องทั้งหมด + เร่งจังหวะทีมศัตรู',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Sting Dystopia',
      target: 'SINGLE',
      multiplier: 3.2,
      bonusIfPoisonedPct: 30,
      descTh: 'โจมตีเดี่ยว 320% ATK (แรงขึ้น +30% เมื่อเป้าติดพิษ)',
    },
    passive: {
      name: 'Tactical Execution',
      profileBuffs: ['ATK_UP', 'TACTICAL_MASTERY'],
      bonusDmgVsDebuffedPct: 15,
      powerUpAtkPct: 8,
      descTh: 'ATK Up (+8%) และ Tactical Mastery โจมตีเป้าที่ติดดีบัฟแรงขึ้น +15%',
    },
  },
  'dark-kiva': {
    spriteId: 'dark-kiva',
    displayName: 'Dark Kiva',
    tier: 'MINI_BOSS',
    element: 'Fire',
    basic: {
      slot: 'BASIC',
      name: 'Fang Bite',
      target: 'SINGLE',
      multiplier: 1.05,
      lifestealPct: 15,
      descTh: 'โจมตีเดี่ยว 105% ATK + ดูดเลือด 15%',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Bloody Slash',
      target: 'SINGLE',
      multiplier: 1.8,
      cooldownTurns: 2,
      debuffs: [{ kind: 'BURN', turns: 2, labelTh: 'เผาไหม้ 2 เทิร์น' }],
      descTh: 'โจมตีเดี่ยว 180% ATK + Burn 2 เทิร์น',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Darkness Hell Crash',
      target: 'ALL',
      multiplier: 2.85,
      healSelfPct: 20,
      descTh: 'โจมตีหมู่ 285% ATK + ฟื้นฟู HP ตัวเอง 20% Max HP',
    },
    passive: {
      name: 'Demon King Aura',
      profileBuffs: ['BLAZE_AURA', 'HP_REGEN'],
      blazeAuraAtkPct: 10,
      hpRegenPct: 4,
      descTh: 'Fire/Blaze Aura (+10% ATK) และ Rider HP Regen (+4% Max HP/เทิร์น)',
    },
  },
  'storious-boss': {
    spriteId: 'storious-boss',
    displayName: 'Storious / Mage Boss',
    tier: 'MINI_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Ink Verdict',
      target: 'SINGLE',
      multiplier: 1.0,
      debuffs: [{ kind: 'SPD_DOWN', valuePct: 20, turns: 2, labelTh: 'ลด SPD -20% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 100% ATK + ลด SPD 20% (2 เทิร์น)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Grimoire Ward',
      target: 'SINGLE',
      multiplier: 0,
      cooldownTurns: 2,
      selfShieldPct: 20,
      allyBuffs: [{ buffId: 'ENERGY_BARRIER', target: 'SELF', valuePct: 20, turns: 2, labelTh: 'Energy Barrier 20% HP' }],
      debuffs: [{ kind: 'SILENCE_BUFF', turns: 1, labelTh: 'ปิดสกิล/บัฟ 1 เทิร์น' }],
      descTh: 'กาง Energy Barrier (20% HP) และปิดบัฟ/สกิลเป้าหมาย 1 เทิร์น',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Ending Verse',
      target: 'ALL',
      multiplier: 2.7,
      dispelTargetBuffs: 1,
      descTh: 'โจมตีหมู่ 270% ATK + ล้างบัฟทีมผู้เล่นคนละ 1 อย่าง',
    },
    passive: {
      name: 'Forbidden Tome',
      profileBuffs: ['ENERGY_BARRIER', 'ANTI_HACK'],
      startShieldPct: 16,
      antiHackOnce: true,
      descTh: 'เริ่มฉากพร้อม Energy Barrier (16% HP) และ Anti-Magic/Anti-Hack กันดีบัฟแรก 1 ครั้ง',
    },
  },

  // =========================================================================
  // กลุ่มที่ 3: บอสใหญ่ (6 ตัว)
  // =========================================================================
  'kamen-rider-gemn-zombie': {
    spriteId: 'kamen-rider-gemn-zombie',
    displayName: 'Kamen Rider Genm (Zombie Gamer)',
    tier: 'FINAL_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Zombie Slash',
      target: 'SINGLE',
      multiplier: 1.1,
      debuffs: [{ kind: 'HEAL_BLOCK', valuePct: 50, turns: 2, labelTh: 'ลดฮีล -50% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 110% ATK + ลดการฮีล 50% (2 เทิร์น)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Bugster Outbreak',
      target: 'ALL',
      multiplier: 1.9,
      cooldownTurns: 2,
      debuffs: [{ kind: 'SPD_DOWN', valuePct: 22, turns: 2, labelTh: 'ลด SPD -22% (2 เทิร์น)' }],
      descTh: 'โจมตีหมู่ 190% ATK + ลด SPD 22% (2 เทิร์น)',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Critical Dead',
      target: 'SINGLE',
      multiplier: 3.6,
      dispelTargetBuffs: 1,
      descTh: 'โจมตีเดี่ยว 360% ATK + ล้างบัฟ 1 อย่าง',
    },
    passive: {
      name: 'Dangerous Zombie',
      profileBuffs: ['FINAL_FORM_REVIVE'],
      extraLifeRevivePct: 35,
      descTh: 'Extra Life / Final Form Revive ฟื้นคืนชีพ 1 ครั้งที่ 35% Max HP',
    },
  },
  'kamen-rider-cronus': {
    spriteId: 'kamen-rider-cronus',
    displayName: 'Kamen Rider Cronus',
    tier: 'FINAL_BOSS',
    element: 'Wind',
    basic: {
      slot: 'BASIC',
      name: 'Chrono Edge',
      target: 'SINGLE',
      multiplier: 1.05,
      debuffs: [{ kind: 'GAUGE_DRAIN', valuePct: 10, turns: 0, labelTh: 'ลดเกจ -10 EN' }],
      descTh: 'โจมตีเดี่ยว 105% ATK + ลดเกจ Energy 10 หน่วย',
    },
    active: {
      slot: 'ACTIVE',
      name: 'PAUSE',
      target: 'ALL',
      multiplier: 0,
      cooldownTurns: 3,
      pauseHeroesTurns: 1,
      debuffs: [{ kind: 'FREEZE', turns: 1, labelTh: 'หยุดเวลา 1 เทิร์น' }],
      descTh: 'หยุด Action Order ทีมผู้เล่น 1 เทิร์น (คูลดาวน์ 3 เทิร์น)',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Critical Crews-Aid',
      target: 'SINGLE',
      multiplier: 3.7,
      alwaysCritIfTargetDebuffed: true,
      descTh: 'โจมตีเดี่ยว 370% ATK (การันตีคริติคอลเมื่อเป้าหมายติดสถานะ)',
    },
    passive: {
      name: 'Clock Reset',
      profileBuffs: ['PURIFY_RESET'],
      clockReset: { thresholdPct: 30, healPct: 25 },
      descTh: 'Purify / Clock Reset เมื่อ HP < 30% ล้างดีบัฟตัวเองทั้งหมดและฟื้น HP 25% (1 ครั้ง)',
    },
  },
  'evolto-cobra': {
    spriteId: 'evolto-cobra',
    displayName: 'Evolto (Cobra Form)',
    tier: 'FINAL_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Evoltic Shot',
      target: 'SINGLE',
      multiplier: 1.1,
      debuffs: [{ kind: 'DEF_DOWN', valuePct: 20, turns: 2, labelTh: 'ลด DEF -20% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 110% ATK + ลด DEF 20% (2 เทิร์น)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Cobra Venom',
      target: 'SINGLE',
      multiplier: 2.0,
      cooldownTurns: 2,
      debuffs: [
        { kind: 'ATK_DOWN', valuePct: 20, turns: 2, labelTh: 'ลด ATK -20% (2 เทิร์น)' },
        { kind: 'DEF_DOWN', valuePct: 20, turns: 2, labelTh: 'ลด DEF -20% (2 เทิร์น)' },
      ],
      descTh: 'โจมตีเดี่ยว 200% ATK + ลด ATK/DEF 20% (2 เทิร์น)',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Evoltic Finish',
      target: 'ALL',
      multiplier: 3.1,
      descTh: 'โจมตีหมู่ 310% ATK',
    },
    passive: {
      name: 'Evol Hazard Growth',
      profileBuffs: ['RIDER_POWER_UP'],
      stackPowerPerTurn: { atkPct: 8, maxStacks: 5 },
      descTh: 'Rider Power Up ซ้อนทับ +8% ATK ทุกเทิร์นของตัวเอง (สูงสุด 5 ชั้น = +40%)',
    },
  },
  'evolto-ultimate': {
    spriteId: 'evolto-ultimate',
    displayName: 'Evolto (Black Hole / Ultimate)',
    tier: 'FINAL_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Gravity Pull',
      target: 'SINGLE',
      multiplier: 1.2,
      debuffs: [{ kind: 'GAUGE_DRAIN', valuePct: 12, turns: 0, labelTh: 'ดูดเกจ -12 EN' }],
      descTh: 'โจมตีเดี่ยว 120% ATK + ดูดเกจ Energy 12 หน่วย',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Planet Devourer',
      target: 'ALL',
      multiplier: 0,
      cooldownTurns: 2,
      stealBuffsToShield: true,
      selfShieldPct: 18,
      descTh: 'ดูดโล่และบัฟจากทีมผู้เล่นแปลงเป็น Energy Barrier ให้ตัวเอง (ขั้นต่ำ 18% HP)',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Black Hole Break',
      target: 'ALL',
      multiplier: 4.2,
      dispelTargetBuffs: 'ALL',
      descTh: 'โจมตีหมู่ 420% ATK + ล้างบัฟทีมผู้เล่นทั้งหมด',
    },
    passive: {
      name: 'Event Horizon',
      profileBuffs: ['DEBUFF_IMMUNITY', 'ENERGY_BARRIER'],
      debuffImmunity: true,
      startShieldPct: 22,
      descTh: 'Debuff Immunity ต้านสถานะผิดปกติถาวร + Energy Barrier เริ่มต้น 22% Max HP',
    },
  },
  'kamen-rider-ark-zero': {
    spriteId: 'kamen-rider-ark-zero',
    displayName: 'Kamen Rider Ark-Zero',
    tier: 'FINAL_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Malice Shot',
      target: 'SINGLE',
      multiplier: 1.15,
      debuffs: [{ kind: 'MARK_VULN', valuePct: 22, turns: 2, labelTh: 'มาร์กดาเมจ +22% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 115% ATK + แปะมาร์กดาเมจ (+22% · 2 เทิร์น)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Malice Projection',
      target: 'ALL_ALLIES',
      multiplier: 0,
      cooldownTurns: 2,
      allyBuffs: [
        { buffId: 'ATK_UP', target: 'ALL_ALLIES', valuePct: 28, turns: 2, labelTh: 'ATK Up +28% (2 เทิร์น)' },
        { buffId: 'DEF_UP', target: 'SELF', valuePct: 20, turns: 2, labelTh: 'DEF Up +20% (2 เทิร์น)' },
      ],
      descTh: 'จำลองโคลนความมุ่งร้าย มอบ ATK Up (+28%) ทั้งทีมศัตรู และ DEF Up ให้ตัวเอง',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'All Extinction',
      target: 'HIGHEST_ATK_HERO',
      multiplier: 4.3,
      debuffs: [{ kind: 'GAUGE_DRAIN', valuePct: 25, turns: 0, labelTh: 'ลดเกจ -25 EN' }],
      descTh: 'โจมตีเป้าหมาย ATK สูงสุด 430% ATK + ลดเกจ Energy 25 หน่วย',
    },
    passive: {
      name: 'Ark Protocol',
      profileBuffs: ['ANTI_HACK', 'SYSTEM_RESTORE'],
      antiHackOnce: true,
      systemRestore: { healPct: 4, cleanseCount: 1 },
      descTh: 'Anti-Magic/Anti-Hack กันดีบัฟแรก + System Restore ฟื้น HP 4% และล้างดีบัฟ 1 อย่างทุกต้นเทิร์น',
    },
  },
  'ohma-zi-o': {
    spriteId: 'ohma-zi-o',
    displayName: 'Ohma Zi-O',
    tier: 'FINAL_BOSS',
    element: 'Fire',
    basic: {
      slot: 'BASIC',
      name: 'Sovereign Strike',
      target: 'SINGLE',
      multiplier: 1.25,
      ignoreShieldPct: 35,
      descTh: 'โจมตีเดี่ยว 125% ATK (ทะลุโล่ 35%)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Time Shift',
      target: 'SELF',
      multiplier: 0,
      cooldownTurns: 3,
      selfActionAdvance: true,
      allyBuffs: [{ buffId: 'BLAZE_AURA', target: 'SELF', valuePct: 25, turns: 2, labelTh: 'Blaze Aura · ATK +25%' }],
      descTh: 'เร่งเทิร์นตัวเองขึ้นแถวหน้า + ปลุก Fire/Blaze Aura (ATK +25% · 2 เทิร์น)',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Ohma Hissatsugeki',
      target: 'ALL',
      multiplier: 4.6,
      dispelTargetBuffs: 2,
      debuffs: [{ kind: 'HEAL_BLOCK', valuePct: 65, turns: 2, labelTh: 'กันฮีล -65% (2 เทิร์น)' }],
      descTh: 'โจมตีหมู่ 460% ATK + ล้างบัฟ 2 อย่าง และกันฮีล 65% (2 เทิร์น)',
    },
    passive: {
      name: 'King of All Time',
      profileBuffs: ['FINAL_FORM_REVIVE', 'BLAZE_AURA'],
      extraLifeRevivePct: 30,
      blazeAuraAtkPct: 14,
      descTh: 'Extra Life / Final Form Revive คืนชีพ 1 ครั้ง (30% HP) + Fire/Blaze Aura (+14% ATK)',
    },
  },

  // =========================================================================
  // กลุ่มที่ 4: บอสอีเวนต์ Mythic (3 ตัว)
  // =========================================================================
  'myth-frost-wolf': {
    spriteId: 'myth-frost-wolf',
    displayName: 'Kamen Rider Datt',
    tier: 'MYTHIC_BOSS',
    element: 'Water',
    basic: {
      slot: 'BASIC',
      name: 'Frostbite Fang',
      target: 'SINGLE',
      multiplier: 1.15,
      debuffs: [{ kind: 'SPD_DOWN', valuePct: 22, turns: 2, labelTh: 'ลด SPD -22% (2 เทิร์น)' }],
      descTh: 'โจมตีเดี่ยว 115% ATK + ลด SPD 22% (2 เทิร์น)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Blizzard Howl',
      target: 'ALL',
      multiplier: 2.1,
      cooldownTurns: 2,
      debuffs: [{ kind: 'FREEZE', turns: 1, chancePct: 28, labelTh: 'Freeze 28% (1 เทิร์น)' }],
      descTh: 'โจมตีหมู่ 210% ATK + โอกาส 28% แช่แข็งเป้าหมาย 1 เทิร์น',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Absolute Zero Hunt',
      target: 'SINGLE',
      multiplier: 4.1,
      hits: 3,
      descTh: 'โจมตี 3 ฮิต รวม 410% ATK',
    },
    passive: {
      name: 'Arctic Velocity',
      profileBuffs: ['ACCEL_AURA', 'SPEED_UP'],
      accelAuraSpdPct: 12,
      dodgePct: 8,
      descTh: 'Accel Aura (+12% SPD ทั้งฝั่งศัตรู) และ Speed Up เพิ่มจังหวะหลบหลีก',
    },
  },
  'myth-aurum-lion': {
    spriteId: 'myth-aurum-lion',
    displayName: 'Kamen Rider Tigre',
    tier: 'MYTHIC_BOSS',
    element: 'Light',
    basic: {
      slot: 'BASIC',
      name: 'Golden Claw',
      target: 'SINGLE',
      multiplier: 1.2,
      bonusVsElement: { element: 'Shadow', bonusPct: 25 },
      descTh: 'โจมตีเดี่ยว 120% ATK (แรงขึ้น +25% ต่อเป้าหมายธาตุเงา)',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Solar Roar',
      target: 'ALL',
      multiplier: 0,
      cooldownTurns: 2,
      cleanseSelf: true,
      debuffs: [{ kind: 'ACC_DOWN', valuePct: 25, turns: 2, labelTh: 'ลดแม่นยำ -25% (2 เทิร์น)' }],
      descTh: 'ล้างดีบัฟตัวเองทั้งหมด + คำรามลดแม่นยำทีมผู้เล่น 25% (2 เทิร์น)',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Radiant Sovereign',
      target: 'ALL',
      multiplier: 4.0,
      healSelfPct: 15,
      descTh: 'โจมตีหมู่ 400% ATK + ฟื้นฟู HP ตัวเอง 15% Max HP',
    },
    passive: {
      name: 'Aegis Sovereign',
      profileBuffs: ['DEBUFF_IMMUNITY', 'DEFENSIVE_WARD'],
      debuffImmunity: true,
      defensiveWardPct: 14,
      descTh: 'Debuff Immunity ต้านสถานะผิดปกติ + Defensive Ward (-14% ดาเมจทั้งฝั่งศัตรู)',
    },
  },
  'myth-crimson-specter': {
    spriteId: 'myth-crimson-specter',
    displayName: 'Kamen Rider Jyao',
    tier: 'MYTHIC_BOSS',
    element: 'Shadow',
    basic: {
      slot: 'BASIC',
      name: 'Crimson Step',
      target: 'LOWEST_HP_HERO',
      multiplier: 1.15,
      descTh: 'พุ่งโจมตีเป้าหมายที่ HP ต่ำสุด 115% ATK',
    },
    active: {
      slot: 'ACTIVE',
      name: 'Blood Mist Veil',
      target: 'SELF',
      multiplier: 0,
      cooldownTurns: 2,
      selfShieldPct: 22,
      selfReflectPct: 22,
      selfReflectTurns: 2,
      allyBuffs: [{ buffId: 'CYBER_BUBBLE', target: 'SELF', valuePct: 22, turns: 2, labelTh: 'Cyber Bubble + สะท้อน 22%' }],
      descTh: 'กาง Cyber Bubble (โล่ 22% HP) + สะท้อนความเสียหาย 22% นาน 2 เทิร์น',
    },
    ultimate: {
      slot: 'ULTIMATE',
      name: 'Cursed Festival',
      target: 'ALL',
      multiplier: 4.3,
      hits: 5,
      bonusPerHeroDebuffPct: 10,
      descTh: 'โจมตีหมู่ 5 ฮิต รวม 430% ATK (+10% ต่อดีบัฟบนทีมผู้เล่น สูงสุด +50%)',
    },
    passive: {
      name: 'Crimson Retribution',
      profileBuffs: ['RIDER_COUNTER', 'CYBER_BUBBLE'],
      counterChancePct: 35,
      counterMult: 0.7,
      startShieldPct: 20,
      startReflectPct: 16,
      startReflectTurns: 2,
      descTh: 'Cyber Bubble เริ่มฉาก (โล่ 20% HP) + Counter สวนกลับ 35% (70% ATK) เมื่อถูกโจมตี',
    },
  },
};

export const ALL_ENEMY_KITS: EnemyKitDefinition[] = Object.values(ENEMY_KITS);

export function resolveEnemyKit(enemy?: EnemyDefinition | null): EnemyKitDefinition {
  if (enemy?.spriteId && ENEMY_KITS[enemy.spriteId]) {
    return ENEMY_KITS[enemy.spriteId];
  }
  // Safe fallback by name match for older stages that omit spriteId
  const name = (enemy?.name || '').toLowerCase();
  if (name.includes('ohma')) return ENEMY_KITS['ohma-zi-o'];
  if (name.includes('evolto') && (name.includes('black') || name.includes('ultimate'))) {
    return ENEMY_KITS['evolto-ultimate'];
  }
  if (name.includes('evolto')) return ENEMY_KITS['evolto-cobra'];
  if (name.includes('cronus')) return ENEMY_KITS['kamen-rider-cronus'];
  if (name.includes('ark-zero') || name.includes('ark zero')) return ENEMY_KITS['kamen-rider-ark-zero'];
  if (name.includes('gemn') || name.includes('genm')) return ENEMY_KITS['kamen-rider-gemn-zombie'];
  if (name.includes('shadow moon')) return ENEMY_KITS['shadow-moon'];
  if (name.includes('greeed')) return ENEMY_KITS['greeed-boss'];
  if (name.includes('horobi')) return ENEMY_KITS['kamen-rider-horobi'];
  if (name.includes('dark kiva')) return ENEMY_KITS['dark-kiva'];
  if (name.includes('storious')) return ENEMY_KITS['storious-boss'];
  if (name.includes('datt') || name.includes('ดัตต์')) return ENEMY_KITS['myth-frost-wolf'];
  if (name.includes('tigre') || name.includes('ทีกุรุ')) return ENEMY_KITS['myth-aurum-lion'];
  if (name.includes('jyao') || name.includes('จาโอ')) return ENEMY_KITS['myth-crimson-specter'];
  if (name.includes('gurongi')) return ENEMY_KITS['gurongi-monster'];
  if (name.includes('worm')) return ENEMY_KITS['worm-monster'];
  if (name.includes('orphnoch')) return ENEMY_KITS['orphnoch-monster'];
  if (name.includes('jyamato')) return ENEMY_KITS['jyamato-monster'];
  if (name.includes('deadman')) return ENEMY_KITS['deadman-monster'];
  if (name.includes('smash')) return ENEMY_KITS['smash-monster'];
  if (name.includes('dopant')) return ENEMY_KITS['dopant-monster'];
  if (name.includes('ghost') || name.includes('cloak')) return ENEMY_KITS['ghost-cloak-monster'];
  if (name.includes('variant') || name.includes('trooper') || name.includes('mirror')) {
    return ENEMY_KITS['shocker-combatman-variant'];
  }
  return ENEMY_KITS['shocker-combatman'];
}

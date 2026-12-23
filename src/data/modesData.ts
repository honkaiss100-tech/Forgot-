import { KAMEN_RIDER_STAGE_BACKGROUNDS, STAGE_BACKGROUNDS } from './stageBackgrounds';
import {
  ArenaLeague,
  BaseBuildingId,
  CrisisMissionDefinition,
  DifficultyTier,
  DimensionBlessing,
  DimensionMapNode,
  DimensionNodeType,
  EnemyDefinition,
  RaidBossDefinition,
  Rarity,
  ResearchTechId,
} from '../types/game';

export const DIMENSION_BLESSINGS: DimensionBlessing[] = [
  {
    id: 'dim-atk-1',
    name: 'Crimson Fang Protocol',
    rarity: 'R',
    description: 'ATK ทั้งทีม +18% ในการสำรวจมิตินี้',
    atkPct: 18,
  },
  {
    id: 'dim-hp-1',
    name: 'Aegis Vitality Matrix',
    rarity: 'R',
    description: 'Max HP ทั้งทีม +22% และเพิ่ม DEF +12%',
    hpPct: 22,
    defPct: 12,
  },
  {
    id: 'dim-spd-1',
    name: 'Mach Chrono Gear',
    rarity: 'R',
    description: 'SPD ทั้งทีม +16% ออกเทิร์นไวขึ้น',
    spdPct: 16,
  },
  {
    id: 'dim-crit-2',
    name: 'Hyperion Overdrive',
    rarity: 'SR',
    description: 'เพิ่มโอกาสคริติคอล +22% และ ATK +20%',
    critPct: 22,
    atkPct: 20,
  },
  {
    id: 'dim-life-2',
    name: 'Phantom Drain Core',
    rarity: 'SR',
    description: 'ดูดเลือด 15% จากดาเมจที่ทำได้ตลอดการสำรวจ',
    lifestealPct: 15,
  },
  {
    id: 'dim-energy-2',
    name: 'Zero-Point Dynamo',
    rarity: 'SR',
    description: 'เริ่มต้นต่อสู้ด้วย Energy +25 และ ATK +14%',
    startEnergy: 25,
    atkPct: 14,
  },
  {
    id: 'dim-ur-1',
    name: 'Curio: Black Hole Singularity',
    rarity: 'SSR',
    description: 'ATK +35%, Crit +20% และดูดเลือด 12% ตลอดการสำรวจ',
    atkPct: 35,
    critPct: 20,
    lifestealPct: 12,
  },
  {
    id: 'dim-ur-2',
    name: 'Curio: Sovereign Chrono Crown',
    rarity: 'SSR',
    description: 'HP +35%, DEF +25%, SPD +20% และ Energy เริ่มต้น +30',
    hpPct: 35,
    defPct: 25,
    spdPct: 20,
    startEnergy: 30,
  },
];

export const DIMENSION_DIFFICULTIES = [
  { level: 1, label: 'World I · Divergent', recPower: 2600, mult: 1.25, coinReward: 150 },
  { level: 2, label: 'World II · Mirror', recPower: 6800, mult: 2.25, coinReward: 280 },
  { level: 3, label: 'World III · Abyssal', recPower: 13500, mult: 3.6, coinReward: 460 },
  { level: 4, label: 'World IV · Torture', recPower: 22500, mult: 5.4, coinReward: 720 },
];

export function generateDimensionMap(difficulty: number): DimensionMapNode[] {
  const nodes: DimensionMapNode[] = [];
  const lanePools: DimensionNodeType[][] = [
    ['COMBAT', 'COMBAT', 'TREASURE'],
    ['COMBAT', 'ELITE', 'REST'],
    ['ELITE', 'SHOP', 'TREASURE'],
    ['ELITE', 'REST', 'SHOP'],
  ];

  for (let step = 0; step < 4; step++) {
    const pool = [...lanePools[step]].sort(() => Math.random() - 0.5);
    for (let lane = 0; lane < 3; lane++) {
      const type = pool[lane];
      const titleMap: Record<DimensionNodeType, string> = {
        COMBAT: 'Combat Anomaly',
        ELITE: 'Elite Vanguard',
        SHOP: 'Herta Curio Shop',
        REST: 'Respite Sanctuary',
        TREASURE: 'Dimensional Vault',
        BOSS: 'Evolto Core Boss',
      };
      nodes.push({
        id: `dim-s${step}-l${lane}`,
        step,
        lane,
        type,
        title: `${titleMap[type]} · D${difficulty}`,
        cleared: false,
      });
    }
  }

  nodes.push({
    id: 'dim-s4-boss',
    step: 4,
    lane: 1,
    type: 'BOSS',
    title: `Evolto · Dimension Sovereign (Lv.${10 * difficulty})`,
    cleared: false,
  });

  return nodes;
}

export function buildDimensionEnemies(nodeType: DimensionNodeType, difficulty: number): EnemyDefinition[] {
  const scale = DIMENSION_DIFFICULTIES[Math.max(0, difficulty - 1)].mult;
  const dimBossPool: Array<{ spriteId: EnemyDefinition['spriteId']; name: string; skill: string; element: EnemyDefinition['element'] }> = [
    { spriteId: 'evolto-cobra', name: 'Evolto (Cobra Form)', skill: 'Black Hole Singularity', element: 'Shadow' },
    { spriteId: 'kamen-rider-cronus', name: 'Kamen Rider Cronus', skill: 'Pause Judgment', element: 'Wind' },
    { spriteId: 'kamen-rider-ark-zero', name: 'Kamen Rider Ark-Zero', skill: 'All Extinction', element: 'Shadow' },
    { spriteId: 'ohma-zi-o', name: 'Ohma Zi-O', skill: 'Oma Time Collapse', element: 'Fire' },
  ];
  const miniPool: Array<{ spriteId: EnemyDefinition['spriteId']; name: string; skill: string; element: EnemyDefinition['element'] }> = [
    { spriteId: 'shadow-moon', name: 'Shadow Moon', skill: 'Satan Saber', element: 'Shadow' },
    { spriteId: 'greeed-boss', name: 'Greeed / Monster Boss', skill: 'Core Medal Burst', element: 'Wind' },
    { spriteId: 'kamen-rider-horobi', name: 'Kamen Rider Horobi', skill: 'Sting Dystopia', element: 'Shadow' },
    { spriteId: 'dark-kiva', name: 'Dark Kiva', skill: 'Wake Up III', element: 'Fire' },
    { spriteId: 'storious-boss', name: 'Storious / Mage Boss', skill: 'Grimoire Ruin', element: 'Shadow' },
  ];
  const normalPool: Array<{ spriteId: EnemyDefinition['spriteId']; name: string; skill: string; element: EnemyDefinition['element'] }> = [
    { spriteId: 'shocker-combatman', name: 'Shocker Combatman', skill: 'Shocker Strike', element: 'Shadow' },
    { spriteId: 'gurongi-monster', name: 'Gurongi Monster', skill: 'Gegeru Fang', element: 'Fire' },
    { spriteId: 'worm-monster', name: 'Worm Monster', skill: 'Clock Slash', element: 'Wind' },
    { spriteId: 'orphnoch-monster', name: 'Orphnoch Monster', skill: 'Ash Impale', element: 'Earth' },
    { spriteId: 'jyamato-monster', name: 'Jyamato Monster', skill: 'Vine Lash', element: 'Earth' },
    { spriteId: 'deadman-monster', name: 'Deadman Monster', skill: 'Stamp Burst', element: 'Shadow' },
    { spriteId: 'smash-monster', name: 'Smash Monster', skill: 'Nebula Punch', element: 'Earth' },
    { spriteId: 'dopant-monster', name: 'Dopant Monster', skill: 'Memory Pulse', element: 'Psychic' },
    { spriteId: 'ghost-cloak-monster', name: 'Ghost / Cloak Monster', skill: 'Spectral Scythe', element: 'Shadow' },
    { spriteId: 'shocker-combatman-variant', name: 'Shocker Combatman (Variant)', skill: 'Skull Rush', element: 'Shadow' },
  ];

  if (nodeType === 'BOSS') {
    const bossPick = dimBossPool[(difficulty - 1) % dimBossPool.length];
    const escortPick = miniPool[(difficulty - 1) % miniPool.length];
    return [
      {
        id: `dim-guard-${difficulty}`,
        name: escortPick.name,
        isBoss: false,
        spriteId: escortPick.spriteId,
        level: 8 * difficulty,
        element: escortPick.element,
        hp: Math.round(1300 * scale),
        atk: Math.round(145 * scale),
        def: Math.round(65 * scale),
        spd: 112 + difficulty * 4,
        skillName: escortPick.skill,
        skillMultiplier: 1.45,
        palette: { body: '#312E81', dark: '#090A0F', accent: '#A855F7', eye: '#E879F9' },
      },
      {
        id: `dim-boss-${difficulty}`,
        name: bossPick.name,
        isBoss: true,
        spriteId: bossPick.spriteId,
        level: 10 * difficulty,
        element: bossPick.element,
        hp: Math.round(3600 * scale),
        atk: Math.round(230 * scale),
        def: Math.round(98 * scale),
        spd: 122 + difficulty * 5,
        skillName: bossPick.skill,
        skillMultiplier: 1.85,
        palette: { body: '#450A0A', dark: '#090A0F', accent: '#F59E0B', eye: '#EF4444' },
      },
    ];
  }
  if (nodeType === 'ELITE') {
    const eliteA = miniPool[(difficulty - 1) % miniPool.length];
    const eliteB = miniPool[difficulty % miniPool.length];
    return [
      {
        id: `dim-elite-a-${difficulty}`,
        name: eliteA.name,
        isBoss: false,
        spriteId: eliteA.spriteId,
        level: 7 * difficulty,
        element: eliteA.element,
        hp: Math.round(1900 * scale),
        atk: Math.round(165 * scale),
        def: Math.round(80 * scale),
        spd: 115 + difficulty * 3,
        skillName: eliteA.skill,
        skillMultiplier: 1.6,
        palette: { body: '#1E293B', dark: '#090A0F', accent: '#38BDF8', eye: '#FDE047' },
      },
      {
        id: `dim-elite-b-${difficulty}`,
        name: eliteB.name,
        isBoss: false,
        spriteId: eliteB.spriteId,
        level: 7 * difficulty,
        element: eliteB.element,
        hp: Math.round(1550 * scale),
        atk: Math.round(180 * scale),
        def: Math.round(62 * scale),
        spd: 120 + difficulty * 3,
        skillName: eliteB.skill,
        skillMultiplier: 1.55,
        palette: { body: '#7F1D1D', dark: '#18181B', accent: '#F97316', eye: '#FDE047' },
      },
    ];
  }
  const mobA = normalPool[(difficulty * 2) % normalPool.length];
  const mobB = normalPool[(difficulty * 2 + 1) % normalPool.length];
  return [
    {
      id: `dim-mob-a-${difficulty}`,
      name: mobA.name,
      isBoss: false,
      spriteId: mobA.spriteId,
      level: 5 * difficulty,
      element: mobA.element,
      hp: Math.round(950 * scale),
      atk: Math.round(110 * scale),
      def: Math.round(45 * scale),
      spd: 98 + difficulty * 2,
      skillName: mobA.skill,
      skillMultiplier: 1.35,
      palette: { body: '#4C1D95', dark: '#1E1B4B', accent: '#C084FC', eye: '#22D3EE' },
    },
    {
      id: `dim-mob-b-${difficulty}`,
      name: mobB.name,
      isBoss: false,
      spriteId: mobB.spriteId,
      level: 5 * difficulty,
      element: mobB.element,
      hp: Math.round(1150 * scale),
      atk: Math.round(125 * scale),
      def: Math.round(52 * scale),
      spd: 104 + difficulty * 2,
      skillName: mobB.skill,
      skillMultiplier: 1.4,
      palette: { body: '#334155', dark: '#0F172A', accent: '#CBD5E1', eye: '#F87171' },
    },
  ];
}

export const DIMENSION_WEEKLY_RIVALS = [
  { name: '[BOT] Decade Nexus AI', score: 9400 },
  { name: '[BOT] Kabuto Clock AI', score: 7850 },
  { name: '[BOT] DGP Automaton', score: 6200 },
  { name: '[BOT] Build Lab Bot', score: 4400 },
  { name: '[BOT] Zea Tactical Bot', score: 2600 },
];

export const CRISIS_MISSIONS: CrisisMissionDefinition[] = [
  {
    id: 'crisis-train-1',
    category: 'TRAINING',
    code: 'TR-01',
    name: 'Mirror World Simulation',
    description: 'ภารกิจฝึกฝนเข้มข้นในโลกกระจก (Ryuki) — ฟาร์ม EXP Pool จำนวนมากเพื่ออัปเลเวล Rider',
    backgroundImage: STAGE_BACKGROUNDS.ryukiMirror,
    specialCondition: 'โบนัส Training: ได้รับ EXP ×2 และทีม SPD +15%',
    recommendedPower: 2200,
    enemies: [
      {
        id: 'cr-tr1-a',
        name: 'Shocker Combatman (Variant)',
        isBoss: false,
        spriteId: 'shocker-combatman-variant',
        level: 7,
        element: 'Shadow',
        hp: 1080,
        atk: 110,
        def: 48,
        spd: 102,
        skillName: 'Skull Strike',
        skillMultiplier: 1.35,
        palette: { body: '#334155', dark: '#0F172A', accent: '#38BDF8', eye: '#22D3EE' },
      },
      {
        id: 'cr-tr1-b',
        name: 'Dopant Monster',
        isBoss: false,
        spriteId: 'dopant-monster',
        level: 7,
        element: 'Lightning',
        hp: 1120,
        atk: 118,
        def: 45,
        spd: 108,
        skillName: 'Memory Dash',
        skillMultiplier: 1.4,
        palette: { body: '#1E293B', dark: '#090A0F', accent: '#FACC15', eye: '#FDE047' },
      },
    ],
    rewards: { gold: 650, exp: 1650, gems: 50, coreCrystal: 2, skillModule: 1, gearAlloy: 2, equipDropChance: 0.25 },
  },
  {
    id: 'crisis-mat-1',
    category: 'MATERIAL',
    code: 'MT-01',
    name: 'Helheim Quarry Expedition',
    description: 'ป่าต่างมิติ Helheim (Gaim) — ฟาร์ม Core Crystal และ Gear Alloy สำหรับอัปเกรดฐานและตัวละคร',
    backgroundImage: STAGE_BACKGROUNDS.helheimForest,
    specialCondition: 'เกราะหินหนา: ศัตรู DEF +20% · ใช้สกิลลดเกราะหรือ Critical เพื่อเจาะทะลุ',
    recommendedPower: 3400,
    enemies: [
      {
        id: 'cr-mt1-a',
        name: 'Smash Monster',
        isBoss: false,
        spriteId: 'smash-monster',
        level: 9,
        element: 'Earth',
        hp: 1680,
        atk: 135,
        def: 92,
        spd: 92,
        skillName: 'Nebula Crush',
        skillMultiplier: 1.5,
        palette: { body: '#A16207', dark: '#422006', accent: '#FACC15', eye: '#38BDF8' },
      },
      {
        id: 'cr-mt1-b',
        name: 'Orphnoch Monster',
        isBoss: false,
        spriteId: 'orphnoch-monster',
        level: 9,
        element: 'Earth',
        hp: 1520,
        atk: 142,
        def: 84,
        spd: 98,
        skillName: 'Steel Sweep',
        skillMultiplier: 1.45,
        palette: { body: '#3F3F46', dark: '#18181B', accent: '#D4AF37', eye: '#F87171' },
      },
    ],
    rewards: { gold: 950, exp: 520, gems: 60, coreCrystal: 12, skillModule: 4, gearAlloy: 14, equipDropChance: 0.35 },
  },
  {
    id: 'crisis-equip-1',
    category: 'EQUIPMENT',
    code: 'EQ-01',
    name: 'Fuuto Rooftop Armory',
    description: 'ดาดฟ้าเมืองฟูโตะ (W) — การันตีโอกาสสูงในการดรอปอุปกรณ์สวมใส่ SR–SSR',
    backgroundImage: STAGE_BACKGROUNDS.fuutoCity,
    specialCondition: 'คลังแสงป้องกัน: ศัตรู ATK +15% · อัตราดรอปอุปกรณ์สูงเป็นพิเศษ',
    recommendedPower: 5200,
    enemies: [
      {
        id: 'cr-eq1-a',
        name: 'Kamen Rider Horobi',
        isBoss: false,
        spriteId: 'kamen-rider-horobi',
        level: 13,
        element: 'Shadow',
        hp: 2150,
        atk: 190,
        def: 105,
        spd: 112,
        skillName: 'Sting Dystopia',
        skillMultiplier: 1.6,
        palette: { body: '#581C87', dark: '#09090B', accent: '#D4AF37', eye: '#F59E0B' },
      },
      {
        id: 'cr-eq1-b',
        name: 'Worm Monster',
        isBoss: false,
        spriteId: 'worm-monster',
        level: 13,
        element: 'Wind',
        hp: 1950,
        atk: 205,
        def: 92,
        spd: 120,
        skillName: 'Clock Slash',
        skillMultiplier: 1.65,
        palette: { body: '#4D7C0F', dark: '#1A2E05', accent: '#A3E635', eye: '#F87171' },
      },
    ],
    rewards: { gold: 1200, exp: 680, gems: 70, coreCrystal: 5, skillModule: 3, gearAlloy: 10, equipDropChance: 0.95 },
  },
  {
    id: 'crisis-skill-1',
    category: 'SKILL_TRIAL',
    code: 'SK-01',
    name: 'Game Area Crucible Trial',
    description: 'บททดสอบสกิลใน Game Area (Ex-Aid) — ปะทะ Kamen Rider Gemn (Zombie Gamer) เพื่อรับ Skill Module',
    backgroundImage: STAGE_BACKGROUNDS.exaidGame,
    specialCondition: 'Skill Trial: ฟื้น Energy ไวขึ้น +30% · บอสใช้ท่าไม้ตายแรงเป็นพิเศษ',
    recommendedPower: 6800,
    enemies: [
      {
        id: 'cr-sk1-boss',
        name: 'Kamen Rider Gemn (Zombie Gamer)',
        isBoss: true,
        spriteId: 'kamen-rider-gemn-zombie',
        level: 16,
        element: 'Shadow',
        hp: 4600,
        atk: 245,
        def: 115,
        spd: 124,
        skillName: 'Critical Dead',
        skillMultiplier: 1.9,
        palette: { body: '#7F1D1D', dark: '#090A0F', accent: '#F59E0B', eye: '#EF4444' },
      },
    ],
    rewards: { gold: 1500, exp: 920, gems: 110, coreCrystal: 8, skillModule: 14, gearAlloy: 6, equipDropChance: 0.65 },
  },
];

export const DIFFICULTY_META: Record<DifficultyTier, { label: string; statMult: number; rewardMult: number; badge: string }> = {
  NORMAL: { label: 'Normal', statMult: 1.15, rewardMult: 1.0, badge: 'text-emerald-300 border-emerald-500/60 bg-emerald-950/50' },
  HARD: { label: 'Hard', statMult: 2.1, rewardMult: 1.85, badge: 'text-amber-300 border-amber-500/60 bg-amber-950/50' },
  EXTREME: { label: 'Extreme', statMult: 3.45, rewardMult: 2.95, badge: 'text-rose-300 border-rose-500/60 bg-rose-950/50' },
};

export const RAID_BOSSES: RaidBossDefinition[] = [
  {
    id: 'raid-daily',
    schedule: 'DAILY',
    spriteId: 'evolto-cobra',
    name: 'Evolto (Cobra Form)',
    subtitle: 'Daily Total Assault · Pandora Tower',
    mechanicTitle: 'Phase Barrier',
    mechanicDesc: 'บอสมี DEF สูงในช่วงเปิดฉาก และเปิดจุดอ่อนทุกๆ 3 เทิร์น เหมาะกับทีม Burst / Ultimate',
    backgroundImage: STAGE_BACKGROUNDS.buildPandora,
    element: 'Shadow',
    baseHp: 14000,
    baseAtk: 245,
    baseDef: 118,
    baseSpd: 120,
    skillName: 'Cobra Evoltic Break',
    skillMultiplier: 1.85,
    recommendedPower: 5800,
  },
  {
    id: 'raid-weekly',
    schedule: 'WEEKLY',
    spriteId: 'kamen-rider-ark-zero',
    name: 'Kamen Rider Ark-Zero',
    subtitle: 'Weekly Total Assault · Ark Satellite',
    mechanicTitle: 'Malice Overdrive',
    mechanicDesc: 'ข้อมูลมืดคำนวณจุดอ่อนและเร่งพลังโจมตีหมู่ใส่นักรบทั้งทีมอย่างรุนแรง',
    backgroundImage: STAGE_BACKGROUNDS.zeroOneArk,
    element: 'Shadow',
    baseHp: 26000,
    baseAtk: 310,
    baseDef: 148,
    baseSpd: 128,
    skillName: 'All Extinction',
    skillMultiplier: 2.0,
    recommendedPower: 11500,
  },
  {
    id: 'raid-season',
    schedule: 'SEASON',
    spriteId: 'ohma-zi-o',
    name: 'Ohma Zi-O · Overlord',
    subtitle: 'Seasonal Apex Raid · Clockwork Throne',
    mechanicTitle: 'Chrono Overdrive',
    mechanicDesc: 'จอมมารแห่งกาลเวลาเร่งความเร็วและพลังทำลายทุกเทิร์น ทำดาเมจสูงสุดเพื่อชิงอันดับซีซัน',
    backgroundImage: STAGE_BACKGROUNDS.zioClock,
    element: 'Fire',
    baseHp: 42000,
    baseAtk: 380,
    baseDef: 178,
    baseSpd: 138,
    skillName: 'Oma Zi-O Hissatsu Geki',
    skillMultiplier: 2.15,
    recommendedPower: 18500,
  },
  {
    id: 'raid-coop',
    schedule: 'COOP_EVENT',
    spriteId: 'evolto-ultimate',
    name: 'World Rift: Ultimate Evolto',
    subtitle: 'Co-op Global Event Raid · DGP Arena',
    mechanicTitle: 'Global Rift HP Sync',
    mechanicDesc: 'ร่วมมือกันลดพลังชีวิตบอสโลก (1,000,000 HP) เพื่อปลดล็อกรางวัล Milestone ทั้งเซิร์ฟเวอร์',
    backgroundImage: STAGE_BACKGROUNDS.geatsDgp,
    element: 'Shadow',
    baseHp: 52000,
    baseAtk: 330,
    baseDef: 155,
    baseSpd: 132,
    skillName: 'Planetary Devour',
    skillMultiplier: 2.05,
    recommendedPower: 10500,
  },
];

export const RAID_COOP_MILESTONES = [
  { damageRequired: 3000, raidCoins: 150, gems: 120, label: '3,000 DMG Contribution' },
  { damageRequired: 10000, raidCoins: 300, gems: 220, label: '10,000 DMG Contribution' },
  { damageRequired: 25000, raidCoins: 550, gems: 400, label: '25,000 DMG Contribution' },
];

export const RAID_LEADERBOARD_RIVALS = [
  { name: '[BOT] Evolto Rift Sentinel', score: 42800 },
  { name: '[BOT] Cross-Z Magma Bot', score: 35600 },
  { name: '[BOT] Grease Blizzard AI', score: 28400 },
  { name: '[BOT] Agito Vanguard AI', score: 19200 },
  { name: '[BOT] Kuuga Sparring Unit', score: 9800 },
];

export interface TowerFloorInfo {
  floor: number;
  zone: number;
  isBossFloor: boolean;
  specialCondition: string | null;
  recommendedPower: number;
  backgroundImage: string;
  enemies: EnemyDefinition[];
  rewards: {
    towerMedals: number;
    gems: number;
    gold: number;
    coreCrystal: number;
  };
}

export function getTowerFloorInfo(floor: number): TowerFloorInfo {
  const f = Math.max(1, Math.min(100, floor));
  const zone = Math.ceil(f / 10);
  const isBossFloor = f % 10 === 0;
  const scale = 0.95 + f * 0.165 + Math.pow(f / 16, 1.72);

  const normalPool: Array<{ spriteId: EnemyDefinition['spriteId']; name: string; skill: string; element: EnemyDefinition['element'] }> = [
    { spriteId: 'shocker-combatman', name: 'Shocker Combatman', skill: 'Shocker Kick', element: 'Shadow' },
    { spriteId: 'gurongi-monster', name: 'Gurongi Monster', skill: 'Gegeru Fang', element: 'Fire' },
    { spriteId: 'worm-monster', name: 'Worm Monster', skill: 'Clock Slash', element: 'Wind' },
    { spriteId: 'orphnoch-monster', name: 'Orphnoch Monster', skill: 'Ash Impale', element: 'Earth' },
    { spriteId: 'shocker-combatman-variant', name: 'Shocker Combatman (Variant)', skill: 'Skull Rush', element: 'Shadow' },
    { spriteId: 'jyamato-monster', name: 'Jyamato Monster', skill: 'Thorn Lash', element: 'Earth' },
    { spriteId: 'deadman-monster', name: 'Deadman Monster', skill: 'Vistamp Burst', element: 'Shadow' },
    { spriteId: 'smash-monster', name: 'Smash Monster', skill: 'Nebula Punch', element: 'Earth' },
    { spriteId: 'dopant-monster', name: 'Dopant Monster', skill: 'Memory Surge', element: 'Psychic' },
    { spriteId: 'ghost-cloak-monster', name: 'Ghost / Cloak Monster', skill: 'Phantom Curse', element: 'Shadow' },
  ];

  const miniBossPool: Array<{ spriteId: EnemyDefinition['spriteId']; name: string; skill: string; element: EnemyDefinition['element'] }> = [
    { spriteId: 'shadow-moon', name: 'Shadow Moon', skill: 'Satan Saber', element: 'Shadow' },
    { spriteId: 'greeed-boss', name: 'Greeed / Monster Boss', skill: 'Medal Ripper', element: 'Wind' },
    { spriteId: 'kamen-rider-horobi', name: 'Kamen Rider Horobi', skill: 'Sting Dystopia', element: 'Shadow' },
    { spriteId: 'dark-kiva', name: 'Dark Kiva', skill: 'Wake Up III', element: 'Fire' },
    { spriteId: 'storious-boss', name: 'Storious / Mage Boss', skill: 'Story Collapse', element: 'Shadow' },
  ];

  const finalBossPool: Array<{ spriteId: EnemyDefinition['spriteId']; name: string; skill: string; element: EnemyDefinition['element'] }> = [
    { spriteId: 'evolto-cobra', name: 'Evolto (Cobra Form)', skill: 'Evoltic Break', element: 'Shadow' },
    { spriteId: 'kamen-rider-gemn-zombie', name: 'Kamen Rider Gemn (Zombie Gamer)', skill: 'Critical Dead', element: 'Shadow' },
    { spriteId: 'kamen-rider-cronus', name: 'Kamen Rider Cronus', skill: 'Critical Crews-Aid', element: 'Wind' },
    { spriteId: 'kamen-rider-ark-zero', name: 'Kamen Rider Ark-Zero', skill: 'All Extinction', element: 'Shadow' },
    { spriteId: 'ohma-zi-o', name: 'Ohma Zi-O', skill: 'Oma Time Break', element: 'Fire' },
    { spriteId: 'evolto-ultimate', name: 'Evolto · Black Hole Apex', skill: 'Cosmic Singularity', element: 'Shadow' },
  ];

  const zoneBoss = f === 100 ? finalBossPool[5] : finalBossPool[(zone - 1) % 5];
  const zoneEscort = miniBossPool[(zone - 1) % miniBossPool.length];

  let specialCondition: string | null = null;
  if (isBossFloor) {
    specialCondition = `Zone ${zone} Guardian: ${zoneBoss.name} คุมหอคอยประจำเขต (ATK +15%)`;
  } else if (f % 5 === 0) {
    specialCondition = 'Energy Overcharge: ทีมฮีโร่เริ่มด้วย Energy +25';
  } else if (f % 4 === 0) {
    specialCondition = 'Gravity Field: ศัตรู SPD +12%';
  } else if (f % 3 === 0) {
    specialCondition = 'Hyper Strike: ทีมฮีโร่ ATK +15% แต่ DEF -10%';
  }

  const bg = KAMEN_RIDER_STAGE_BACKGROUNDS[(zone - 1) % KAMEN_RIDER_STAGE_BACKGROUNDS.length];
  const mobA = normalPool[(f - 1) % normalPool.length];
  const mobB = normalPool[(f + 3) % normalPool.length];

  const enemies: EnemyDefinition[] = isBossFloor
    ? [
        {
          id: `tower-escort-${f}`,
          name: `${zoneEscort.name} (F${f})`,
          isBoss: false,
          spriteId: zoneEscort.spriteId,
          level: f,
          element: zoneEscort.element,
          hp: Math.round(900 * scale),
          atk: Math.round(95 * scale),
          def: Math.round(48 * scale),
          spd: Math.min(185, 96 + f),
          skillName: zoneEscort.skill,
          skillMultiplier: 1.45,
          palette: { body: '#334155', dark: '#0F172A', accent: '#94A3B8', eye: '#38BDF8' },
        },
        {
          id: `tower-boss-${f}`,
          name: `${zoneBoss.name} (Zone ${zone})`,
          isBoss: true,
          spriteId: zoneBoss.spriteId,
          level: f + 2,
          element: zoneBoss.element,
          hp: Math.round(2450 * scale),
          atk: Math.round(145 * scale),
          def: Math.round(68 * scale),
          spd: Math.min(195, 108 + f),
          skillName: zoneBoss.skill,
          skillMultiplier: 1.85,
          palette: { body: '#7F1D1D', dark: '#090A0F', accent: '#F59E0B', eye: '#EF4444' },
        },
      ]
    : [
        {
          id: `tower-mob1-${f}`,
          name: `${mobA.name} F${f}`,
          isBoss: false,
          spriteId: mobA.spriteId,
          level: f,
          element: mobA.element,
          hp: Math.round(780 * scale),
          atk: Math.round(85 * scale),
          def: Math.round(38 * scale),
          spd: Math.min(175, 92 + f),
          skillName: mobA.skill,
          skillMultiplier: 1.38,
          palette: { body: '#312E81', dark: '#090A0F', accent: '#A855F7', eye: '#FDE047' },
        },
        {
          id: `tower-mob2-${f}`,
          name: `${mobB.name} F${f}`,
          isBoss: false,
          spriteId: mobB.spriteId,
          level: f,
          element: mobB.element,
          hp: Math.round(720 * scale),
          atk: Math.round(94 * scale),
          def: Math.round(34 * scale),
          spd: Math.min(180, 98 + f),
          skillName: mobB.skill,
          skillMultiplier: 1.42,
          palette: { body: '#9A3412', dark: '#431407', accent: '#FB923C', eye: '#FEF08A' },
        },
      ];

  return {
    floor: f,
    zone,
    isBossFloor,
    specialCondition,
    recommendedPower: Math.round(1350 + f * 440 + Math.pow(f / 12, 1.5) * 180),
    backgroundImage: bg,
    enemies,
    rewards: {
      towerMedals: isBossFloor ? 80 + zone * 20 : 20 + Math.floor(f / 5) * 5,
      gems: isBossFloor ? 220 + zone * 30 : f % 5 === 0 ? 95 : 40,
      gold: 550 + f * 85,
      coreCrystal: isBossFloor ? 10 : 3,
    },
  };
}

export const TOWER_SEASON_RIVALS = [
  { name: '[BOT] Chronos Sentinel', floor: 92 },
  { name: '[BOT] Ohma Phantom AI', floor: 78 },
  { name: '[BOT] Decade Nexus AI', floor: 55 },
  { name: '[BOT] Agito Vanguard AI', floor: 34 },
  { name: '[BOT] Kuuga Sparring Unit', floor: 15 },
];

export interface BaseBuildingConfig {
  id: BaseBuildingId;
  name: string;
  role: string;
  description: string;
  baseUpgradeGold: number;
  baseUpgradeAlloy: number;
}

export const BASE_BUILDINGS: BaseBuildingConfig[] = [
  {
    id: 'commandCenter',
    name: 'Command Center',
    role: 'ปลดล็อกระบบ & ขยายขีดจำกัดฐาน',
    description: 'กำหนดเลเวลสูงสุดของทุกอาคารในฐาน และเพิ่มโบนัสเวลาผลิตออฟไลน์',
    baseUpgradeGold: 800,
    baseUpgradeAlloy: 6,
  },
  {
    id: 'trainingRoom',
    name: 'Training Room',
    role: 'ผลิต EXP อัตโนมัติ',
    description: 'สร้าง EXP Pool อย่างต่อเนื่องแม้ออฟไลน์ เพื่ออัปเลเวล Rider ได้เร็วขึ้น',
    baseUpgradeGold: 600,
    baseUpgradeAlloy: 5,
  },
  {
    id: 'researchLab',
    name: 'Research Lab',
    role: 'ผลิต Research Data & วิจัยบัฟ',
    description: 'ผลิต Research Data สำหรับอัปเกรดเทคโนโลยีเพิ่มค่าพลังถาวรให้ Rider ทั้งทีม',
    baseUpgradeGold: 750,
    baseUpgradeAlloy: 6,
  },
  {
    id: 'workshop',
    name: 'Workshop',
    role: 'คราฟต์อุปกรณ์สวมใส่ & ผลิต Alloy',
    description: 'ปลดล็อกการสร้างอาวุธ เกราะ หมวก และ Relic ระดับสูงจากวัสดุฟาร์ม',
    baseUpgradeGold: 700,
    baseUpgradeAlloy: 5,
  },
  {
    id: 'energyReactor',
    name: 'Energy Reactor',
    role: 'ผลิต Base Energy',
    description: 'จ่ายพลังงาน Base Energy สำหรับส่งทีมออก Dispatch และคราฟต์อุปกรณ์ใน Workshop',
    baseUpgradeGold: 650,
    baseUpgradeAlloy: 5,
  },
  {
    id: 'dispatchCenter',
    name: 'Dispatch Center',
    role: 'ส่ง Rider ออกทำภารกิจ',
    description: 'ส่ง Rider ที่ไม่ได้ใช้ไปทำภารกิจอัตโนมัติเพื่อรับ Gold, Gems, Research Data และวัตถุดิบ',
    baseUpgradeGold: 700,
    baseUpgradeAlloy: 6,
  },
];

export interface ResearchTechConfig {
  id: ResearchTechId;
  name: string;
  description: string;
  perLevelPct: number;
  maxLevel: number;
  baseCostData: number;
}

export const RESEARCH_TECHS: ResearchTechConfig[] = [
  { id: 'atkBoost', name: 'Rider Strike Amplifier', description: 'เพิ่ม ATK ถาวรให้ Rider ทุกตัว', perLevelPct: 4, maxLevel: 10, baseCostData: 40 },
  { id: 'hpBoost', name: 'Nano Armor Vitality', description: 'เพิ่ม Max HP ถาวรให้ Rider ทุกตัว', perLevelPct: 5, maxLevel: 10, baseCostData: 40 },
  { id: 'defBoost', name: 'Reinforced Plating', description: 'เพิ่ม DEF ถาวรให้ Rider ทุกตัว', perLevelPct: 5, maxLevel: 10, baseCostData: 35 },
  { id: 'spdBoost', name: 'Chrono Accelerator', description: 'เพิ่ม SPD ถาวรให้ Rider ทุกตัว', perLevelPct: 3, maxLevel: 10, baseCostData: 50 },
];

export interface DispatchMissionTemplate {
  id: string;
  name: string;
  durationSec: number;
  energyCost: number;
  requiredCenterLevel: number;
  rewards: {
    gold: number;
    exp: number;
    gems: number;
    researchData: number;
    coreCrystal: number;
    gearAlloy: number;
  };
}

export const DISPATCH_MISSIONS: DispatchMissionTemplate[] = [
  {
    id: 'disp-patrol',
    name: 'Sector Perimeter Patrol',
    durationSec: 20,
    energyCost: 15,
    requiredCenterLevel: 1,
    rewards: { gold: 450, exp: 320, gems: 30, researchData: 25, coreCrystal: 3, gearAlloy: 4 },
  },
  {
    id: 'disp-research',
    name: 'Kurogatake Ruin Survey',
    durationSec: 45,
    energyCost: 25,
    requiredCenterLevel: 1,
    rewards: { gold: 780, exp: 520, gems: 55, researchData: 60, coreCrystal: 5, gearAlloy: 6 },
  },
  {
    id: 'disp-elite',
    name: 'Evolto Rift Reconnaissance',
    durationSec: 90,
    energyCost: 40,
    requiredCenterLevel: 2,
    rewards: { gold: 1400, exp: 950, gems: 110, researchData: 110, coreCrystal: 10, gearAlloy: 12 },
  },
];

export const WORKSHOP_RECIPES: Array<{
  id: string;
  name: string;
  rarity: Rarity;
  requiredWorkshopLevel: number;
  goldCost: number;
  alloyCost: number;
  energyCost: number;
}> = [
  { id: 'craft-sr', name: 'Forged SR Rider Gear', rarity: 'SR', requiredWorkshopLevel: 1, goldCost: 500, alloyCost: 8, energyCost: 15 },
  { id: 'craft-ssr', name: 'Masterwork SSR Rider Gear', rarity: 'SSR', requiredWorkshopLevel: 2, goldCost: 1400, alloyCost: 20, energyCost: 30 },
  { id: 'craft-ur', name: 'Mythic UR Sovereign Gear', rarity: 'UR', requiredWorkshopLevel: 3, goldCost: 3200, alloyCost: 45, energyCost: 50 },
];

export const ARENA_LEAGUES: Array<{
  league: ArenaLeague;
  minRating: number;
  color: string;
  seasonGems: number;
}> = [
  { league: 'Bronze', minRating: 0, color: 'text-amber-500 border-amber-700/70 bg-amber-950/40', seasonGems: 150 },
  { league: 'Silver', minRating: 1150, color: 'text-slate-200 border-slate-400/70 bg-slate-800/60', seasonGems: 300 },
  { league: 'Gold', minRating: 1350, color: 'text-yellow-300 border-yellow-500/70 bg-yellow-950/40', seasonGems: 550 },
  { league: 'Diamond', minRating: 1600, color: 'text-cyan-300 border-cyan-400/70 bg-cyan-950/40', seasonGems: 900 },
  { league: 'Champion', minRating: 1900, color: 'text-rose-300 border-rose-500/80 bg-rose-950/50', seasonGems: 1500 },
];

export const ARENA_COSMETICS = [
  { id: 'frame-default', name: 'Standard Cadet Frame', cost: 0, badge: 'CADET', borderClass: 'border-slate-500' },
  { id: 'frame-crimson', name: 'Crimson Rider Crest', cost: 200, badge: 'CRIMSON', borderClass: 'border-rose-500' },
  { id: 'frame-golden', name: 'Golden Mighty Halo', cost: 450, badge: 'MIGHTY', borderClass: 'border-amber-400' },
  { id: 'frame-blackhole', name: 'Evolto Singularity Aura', cost: 800, badge: 'SINGULARITY', borderClass: 'border-violet-400' },
];

export interface ArenaDefenseUnit {
  charId: string;
  formMode?: 'BASE' | 'FINAL';
  level: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  power: number;
}

export interface ArenaOpponent {
  id: string;
  uid?: string;
  commanderName: string;
  league: ArenaLeague;
  rating: number;
  level: number;
  powerScale: number;
  charIds: string[];
  cosmeticBadge: string;
  isBot?: boolean;
  defensePower?: number;
  wins?: number;
  losses?: number;
  defenseUnits?: ArenaDefenseUnit[];
}

export function generateArenaOpponents(playerRating: number, seed = 0): ArenaOpponent[] {
  const pool = [
    { id: 'bot-1', commanderName: '[BOT] Kuuga Sparring Unit', charIds: ['PR-001', 'PR-004', 'PR-007'], offset: -80, scale: 0.78, badge: 'BOT · CADET' },
    { id: 'bot-2', commanderName: '[BOT] Agito Vanguard AI', charIds: ['PR-002', 'PR-005', 'PR-010'], offset: 15, scale: 1.0, badge: 'BOT · CRIMSON' },
    { id: 'bot-3', commanderName: '[BOT] Decade Nexus AI', charIds: ['PR-L01', 'PR-008', 'PR-013'], offset: 95, scale: 1.24, badge: 'BOT · MIGHTY' },
    { id: 'bot-4', commanderName: '[BOT] Evolto Rift Sentinel', charIds: ['PR-003', 'PR-006', 'PR-015'], offset: 185, scale: 1.48, badge: 'BOT · SINGULARITY' },
    { id: 'bot-5', commanderName: '[BOT] Zea Tactical Bot', charIds: ['PR-009', 'PR-012', 'PR-018'], offset: -35, scale: 0.9, badge: 'BOT · CADET' },
    { id: 'bot-6', commanderName: '[BOT] DGP Automaton', charIds: ['PR-011', 'PR-014', 'PR-019'], offset: 60, scale: 1.12, badge: 'BOT · CRIMSON' },
  ];

  const rotated = pool.map((_, idx) => pool[(idx + seed) % pool.length]).slice(0, 4);

  return rotated.map((t, slotIdx) => {
    const offsets = [-80, 15, 95, 185];
    const scales = [0.78, 1.0, 1.24, 1.48];
    const rating = Math.max(950, playerRating + offsets[slotIdx]);
    const league = getArenaLeague(rating).league;
    return {
      id: `${t.id}-${seed}-${slotIdx}`,
      commanderName: t.commanderName,
      league,
      rating,
      level: Math.max(5, Math.round(10 + (rating - 1000) / 35)),
      powerScale: scales[slotIdx],
      charIds: t.charIds,
      cosmeticBadge: t.badge,
      isBot: true,
    };
  });
}

export function getArenaLeague(rating: number) {
  let matched = ARENA_LEAGUES[0];
  for (const item of ARENA_LEAGUES) {
    if (rating >= item.minRating) matched = item;
  }
  return matched;
}

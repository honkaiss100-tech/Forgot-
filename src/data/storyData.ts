import { STAGE_BACKGROUNDS } from './stageBackgrounds';
import {
  EnemyDefinition,
  StoryDifficulty,
  StoryEpisodeDefinition,
  StoryStageReward,
} from '../types/game';

export const STORY_MAX_STAMINA = 60;
export const STORY_STAMINA_REGEN_MS = 4 * 60 * 1000; // +1 stamina every 4 min
export const STORY_REFILL_COST_GEMS = 60;
export const STORY_REFILL_AMOUNT = 30;
export const STORY_DAILY_REFILL_LIMIT = 3;

export const STORY_DIFFICULTY_META: Record<
  StoryDifficulty,
  {
    label: string;
    thLabel: string;
    hpMult: number;
    atkMult: number;
    defMult: number;
    spdMult: number;
    recPowerMult: number;
    staminaAdd: number;
    rewardMult: number;
    badgeClass: string;
    descTh: string;
  }
> = {
  NORMAL: {
    label: 'Normal',
    thLabel: 'เนื้อเรื่องปกติ',
    hpMult: 1.0,
    atkMult: 1.0,
    defMult: 1.0,
    spdMult: 1.0,
    recPowerMult: 1.0,
    staminaAdd: 0,
    rewardMult: 1.0,
    badgeClass: 'bg-emerald-950/70 border-emerald-400/70 text-emerald-300',
    descTh: 'บทเนื้อเรื่องมาตรฐาน เหมาะสำหรับผู้เริ่มต้นและปลดล็อกด่านถัดไป',
  },
  HARD: {
    label: 'Hard',
    thLabel: 'โหมดยาก',
    hpMult: 2.25,
    atkMult: 1.85,
    defMult: 1.75,
    spdMult: 1.12,
    recPowerMult: 2.15,
    staminaAdd: 2,
    rewardMult: 1.8,
    badgeClass: 'bg-amber-950/70 border-amber-400/70 text-amber-300',
    descTh: 'ศัตรูแกร่งขึ้นกว่าเท่าตัว เพิ่ม Skill Module, Core Crystal และโอกาสดรอป Relic SR–SSR',
  },
  DARK: {
    label: 'Dark',
    thLabel: 'โหมดมืด (ท้าทายสูง)',
    hpMult: 3.7,
    atkMult: 2.75,
    defMult: 2.5,
    spdMult: 1.2,
    recPowerMult: 3.6,
    staminaAdd: 4,
    rewardMult: 2.85,
    badgeClass: 'bg-rose-950/80 border-rose-400/80 text-rose-300',
    descTh: 'ระดับ Endgame สุดโหด ล่าอุปกรณ์ SSR–UR, Rider Scrap และ Form Catalyst!',
  },
};

function makeEnemy(
  id: string,
  name: string,
  spriteId: EnemyDefinition['spriteId'],
  level: number,
  element: EnemyDefinition['element'],
  hp: number,
  atk: number,
  def: number,
  spd: number,
  skillName: string,
  skillMultiplier: number,
  isBoss = false
): EnemyDefinition {
  return {
    id,
    name,
    isBoss,
    spriteId,
    level,
    element,
    hp,
    atk,
    def,
    spd,
    skillName,
    skillMultiplier,
    palette: isBoss
      ? { body: '#7F1D1D', dark: '#090A0F', accent: '#F59E0B', eye: '#EF4444' }
      : { body: '#312E81', dark: '#090A0F', accent: '#A855F7', eye: '#FDE047' },
  };
}

export function scaleStoryEnemies(
  enemies: EnemyDefinition[],
  difficulty: StoryDifficulty
): EnemyDefinition[] {
  const m = STORY_DIFFICULTY_META[difficulty];
  return enemies.map((e) => ({
    ...e,
    level: e.level + (difficulty === 'DARK' ? 18 : difficulty === 'HARD' ? 8 : 0),
    hp: Math.round(e.hp * m.hpMult),
    atk: Math.round(e.atk * m.atkMult),
    def: Math.round(e.def * m.defMult),
    spd: Math.min(230, Math.round(e.spd * m.spdMult)),
  }));
}

export function scaleStoryRewards(
  base: StoryStageReward,
  difficulty: StoryDifficulty,
  isFirstClear: boolean
): StoryStageReward {
  const m = STORY_DIFFICULTY_META[difficulty].rewardMult;
  return {
    gold: Math.round(base.gold * m),
    exp: Math.round(base.exp * m),
    gems: Math.round(base.gems * (isFirstClear ? m : 1)),
    commanderExp: Math.round(base.commanderExp * (difficulty === 'DARK' ? 1.55 : difficulty === 'HARD' ? 1.25 : 1)),
    coreCrystal: base.coreCrystal ? Math.max(1, Math.round(base.coreCrystal * m)) : undefined,
    skillModule: base.skillModule ? Math.max(1, Math.round(base.skillModule * m)) : undefined,
    gearAlloy: base.gearAlloy ? Math.max(1, Math.round(base.gearAlloy * m)) : undefined,
    relicRemains:
      difficulty === 'DARK'
        ? (base.relicRemains || 20) + 25
        : difficulty === 'HARD'
          ? (base.relicRemains || 0) + 12
          : base.relicRemains,
    formCatalyst:
      difficulty === 'DARK' && isFirstClear && base.formCatalyst
        ? base.formCatalyst + 1
        : base.formCatalyst,
    relicDropChance: base.relicDropChance
      ? Math.min(1, base.relicDropChance + (difficulty === 'DARK' ? 0.35 : difficulty === 'HARD' ? 0.15 : 0))
      : undefined,
    relicRarity:
      difficulty === 'DARK'
        ? base.relicRarity === 'SSR'
          ? 'UR'
          : 'SSR'
        : difficulty === 'HARD'
          ? base.relicRarity === 'R'
            ? 'SR'
            : 'SSR'
          : base.relicRarity,
  };
}

export const STORY_EPISODES: StoryEpisodeDefinition[] = [
  {
    id: 'ep-1',
    order: 1,
    title: 'Kurogatake Awakening',
    thTitle: 'ตอนที่ 1 · ตื่นขึ้น ณ โบราณสถานคุโรกาทาเกะ',
    eraTag: 'KUUGA ERA',
    summary: 'สัญญาณปริศนาจากเทือกเขาคุโรกาทาเกะปลุกเหล่า Gurongi ให้คืนชีพ ออกเดินทางสืบหาความจริงและปกป้องเมืองโตเกียว',
    backgroundImage: STAGE_BACKGROUNDS.kuugaRuins,
    accentClass: 'from-amber-600/30 to-red-900/40',
    chests: [
      {
        id: 'c1',
        starsRequired: 6,
        label: '6★',
        rewards: { gems: 120, gold: 2500, coreCrystal: 5, exp: 1500 },
      },
      {
        id: 'c2',
        starsRequired: 12,
        label: '12★',
        rewards: { gems: 200, gold: 4500, skillModule: 5, gearAlloy: 8, relicRarity: 'SR' },
      },
      {
        id: 'c3',
        starsRequired: 18,
        label: '18★',
        rewards: { gems: 350, gold: 8000, coreCrystal: 8, formCatalyst: 1, relicRarity: 'SSR' },
      },
    ],
    stages: [
      {
        id: 'story-1-1',
        episodeId: 'ep-1',
        index: 0,
        code: '1-1',
        name: 'เสียงเพรียกจากหุบเขา',
        thSubtitle: 'หน่วยลาดตระเวนเงาปรากฏตัวบริเวณทางเข้าถ้ำ',
        isBoss: false,
        xPct: 12,
        yPct: 68,
        staminaCost: 6,
        recommendedPower: 1400,
        starTurnLimit: 8,
        storyIntro: [
          { speaker: 'ผู้บัญชาการ', role: 'ALLY', text: 'ตรวจพบพลังงานโบราณปะทุขึ้นที่โบราณสถานคุโรกาทาเกะ รีบเข้าพื้นที่ทันที!' },
          { speaker: 'Kuuga', role: 'HERO', text: 'ผมสัมผัสได้ว่าพวกมันกำลังมุ่งหน้าไปที่เมือง… เพื่อรอยยิ้มของทุกคน ผมจะไม่ยอมให้ผ่านไป!' },
        ],
        enemies: [
          makeEnemy('s11-a', 'Shocker Scout', 'shocker-combatman', 3, 'Shadow', 780, 92, 34, 88, 'Shocker Ambush', 1.25),
          makeEnemy('s11-b', 'Gurongi Stalker', 'gurongi-monster', 4, 'Earth', 840, 98, 40, 86, 'Gegeru Fang', 1.3),
        ],
        firstClearRewards: { gold: 900, exp: 650, gems: 60, commanderExp: 90, coreCrystal: 2, relicDropChance: 0.3, relicRarity: 'R' },
        repeatRewards: { gold: 450, exp: 320, gems: 0, commanderExp: 45, gearAlloy: 2 },
      },
      {
        id: 'story-1-2',
        episodeId: 'ep-1',
        index: 1,
        code: '1-2',
        name: 'ทางเดินหินโบราณ',
        thSubtitle: 'ร่องรอยอักขระลินโตะถูกทำลายทีละจุด',
        isBoss: false,
        xPct: 27,
        yPct: 40,
        staminaCost: 6,
        recommendedPower: 1850,
        starTurnLimit: 8,
        storyIntro: [
          { speaker: 'Kuuga', role: 'HERO', text: 'จารึกหินตรงนี้เพิ่งถูกขูดลบไปหมาดๆ ศัตรูไม่ได้มีแค่กลุ่มเดียวแน่' },
        ],
        enemies: [
          makeEnemy('s12-a', 'Gurongi Brute', 'gurongi-monster', 5, 'Fire', 1050, 112, 46, 90, 'Flame Claw', 1.35),
          makeEnemy('s12-b', 'Shocker Trooper', 'shocker-combatman-variant', 5, 'Shadow', 960, 108, 42, 94, 'Skull Rush', 1.3),
        ],
        firstClearRewards: { gold: 1100, exp: 800, gems: 60, commanderExp: 100, skillModule: 2, gearAlloy: 3 },
        repeatRewards: { gold: 520, exp: 380, gems: 0, commanderExp: 50, skillModule: 1 },
      },
      {
        id: 'story-1-3',
        episodeId: 'ep-1',
        index: 2,
        code: '1-3',
        name: 'ค่ายซุ่มโจมตีกลางป่า',
        thSubtitle: 'มินิบอสShadow Moonส่งหน่วยสังหารเข้าขวาง',
        isBoss: false,
        isMiniBoss: true,
        xPct: 42,
        yPct: 66,
        staminaCost: 7,
        recommendedPower: 2350,
        starTurnLimit: 9,
        storyIntro: [
          { speaker: 'Shadow Moon', role: 'BOSS', text: 'มาถึงนี่ได้ก็น่าชื่นชม แต่แสงแห่งอาร์เคิลจะไม่ยอมให้พวกแกก้าวต่อไป!' },
          { speaker: 'ผู้บัญชาการ', role: 'ALLY', text: 'ระวังการโจมตีประสาน! รักษา HP ให้ดีเพื่อเก็บ 3 ดาว!' },
        ],
        enemies: [
          makeEnemy('s13-a', 'Shocker Guard', 'shocker-combatman', 6, 'Shadow', 1120, 118, 48, 92, 'Dark Strike', 1.3),
          makeEnemy('s13-b', 'Shadow Moon', 'shadow-moon', 7, 'Shadow', 1850, 148, 62, 102, 'Satan Saber Slash', 1.55, true),
        ],
        firstClearRewards: { gold: 1400, exp: 1000, gems: 80, commanderExp: 120, coreCrystal: 3, relicDropChance: 0.6, relicRarity: 'SR' },
        repeatRewards: { gold: 650, exp: 480, gems: 0, commanderExp: 60, coreCrystal: 1, relicDropChance: 0.25, relicRarity: 'R' },
      },
      {
        id: 'story-1-4',
        episodeId: 'ep-1',
        index: 3,
        code: '1-4',
        name: 'หมอกควันแห่งเกมสังหาร',
        thSubtitle: 'เสียงกลองเกเกรุดังสะท้อนทั่วโถงถ้ำ',
        isBoss: false,
        xPct: 58,
        yPct: 35,
        staminaCost: 7,
        recommendedPower: 2800,
        starTurnLimit: 9,
        storyIntro: [
          { speaker: 'ผู้บรรยาย', role: 'NARRATOR', text: 'หมอกหนาสีดำแผ่ปกคลุมแท่นบูชา เหล่ามอนสเตอร์เริ่มรวมพลรอบแกนพลังงาน' },
        ],
        enemies: [
          makeEnemy('s14-a', 'Orphnoch Lancer', 'orphnoch-monster', 8, 'Earth', 1350, 138, 60, 98, 'Ash Impale', 1.4),
          makeEnemy('s14-b', 'Gurongi Hunter', 'gurongi-monster', 8, 'Fire', 1420, 145, 56, 100, 'Gegeru Dive', 1.42),
        ],
        firstClearRewards: { gold: 1600, exp: 1150, gems: 70, commanderExp: 125, gearAlloy: 5, relicDropChance: 0.45, relicRarity: 'SR' },
        repeatRewards: { gold: 720, exp: 520, gems: 0, commanderExp: 65, gearAlloy: 3 },
      },
      {
        id: 'story-1-5',
        episodeId: 'ep-1',
        index: 4,
        code: '1-5',
        name: 'หน้าประตูแท่นศิลา',
        thSubtitle: 'ด่านหน้าก่อนถึงแกนกลางโบราณสถาน',
        isBoss: false,
        xPct: 73,
        yPct: 62,
        staminaCost: 8,
        recommendedPower: 3300,
        starTurnLimit: 10,
        storyIntro: [
          { speaker: 'Kuuga', role: 'HERO', text: 'อีกนิดเดียวก็จะถึงใจกลางโบราณสถานแล้ว ทุกคนรวมพลังกัน!' },
        ],
        enemies: [
          makeEnemy('s15-a', 'Ghost Sentinel', 'ghost-cloak-monster', 9, 'Shadow', 1580, 158, 64, 104, 'Spectral Scythe', 1.45),
          makeEnemy('s15-b', 'Dopant Enforcer', 'dopant-monster', 10, 'Psychic', 1650, 152, 70, 98, 'Memory Surge', 1.4),
        ],
        firstClearRewards: { gold: 1850, exp: 1350, gems: 80, commanderExp: 140, skillModule: 3, coreCrystal: 2 },
        repeatRewards: { gold: 800, exp: 580, gems: 0, commanderExp: 70, skillModule: 1, gearAlloy: 2 },
      },
      {
        id: 'story-1-6',
        episodeId: 'ep-1',
        index: 5,
        code: '1-6',
        name: 'ราชาเงาแห่งคุโรกาทาเกะ',
        thSubtitle: 'BOSS · ตัดสินชะตาโบราณสถานกับ Dark Kiva',
        isBoss: true,
        xPct: 88,
        yPct: 38,
        staminaCost: 8,
        recommendedPower: 4000,
        starTurnLimit: 11,
        storyIntro: [
          { speaker: 'Dark Kiva', role: 'BOSS', text: 'พวกเจ้าบุกมาถึงบัลลังก์แห่งความมืดได้… จงรับคมดาบปลิดชีพในนามของรัตติกาล!' },
          { speaker: 'Kuuga', role: 'HERO', text: 'ต่อให้เป็นความมืดที่ลึกที่สุด ผมก็จะส่องแสงข้ามมันไปให้ได้ — แปลงร่าง!' },
        ],
        enemies: [
          makeEnemy('s16-a', 'Gurongi Guard', 'gurongi-monster', 10, 'Fire', 1480, 150, 62, 102, 'Crimson Claw', 1.4),
          makeEnemy('s16-b', 'Dark Kiva', 'dark-kiva', 12, 'Fire', 3450, 212, 88, 114, 'Wake Up III', 1.75, true),
        ],
        firstClearRewards: { gold: 2800, exp: 2000, gems: 150, commanderExp: 200, coreCrystal: 5, skillModule: 4, relicDropChance: 1.0, relicRarity: 'SR' },
        repeatRewards: { gold: 1050, exp: 760, gems: 0, commanderExp: 90, coreCrystal: 2, relicDropChance: 0.45, relicRarity: 'SR' },
      },
    ],
  },
  {
    id: 'ep-2',
    order: 2,
    title: 'Mirror Labyrinth',
    thTitle: 'ตอนที่ 2 · เขาวงกตกระจกข้ามเวลา',
    eraTag: 'RYUKI & KABUTO',
    summary: 'มิติกระจกฉีกออกเชื่อมกับหลุมอุกกาบาตของ Worm กองทัพเงาใช้ความเร็วเหนือเสียงบุกโจมตีทั่วทุกเขต',
    backgroundImage: STAGE_BACKGROUNDS.ryukiMirror,
    accentClass: 'from-cyan-600/30 to-indigo-900/45',
    chests: [
      {
        id: 'c1',
        starsRequired: 6,
        label: '6★',
        rewards: { gems: 160, gold: 4000, coreCrystal: 6, gearAlloy: 8 },
      },
      {
        id: 'c2',
        starsRequired: 12,
        label: '12★',
        rewards: { gems: 260, gold: 6500, skillModule: 6, relicRemains: 40, relicRarity: 'SR' },
      },
      {
        id: 'c3',
        starsRequired: 18,
        label: '18★',
        rewards: { gems: 420, gold: 11000, coreCrystal: 10, formCatalyst: 1, relicRarity: 'SSR' },
      },
    ],
    stages: [
      {
        id: 'story-2-1',
        episodeId: 'ep-2',
        index: 0,
        code: '2-1',
        name: 'รอยร้าวบนบานกระจก',
        thSubtitle: 'ประตูสู่ Mirror World เปิดออกอย่างไร้การเตือน',
        isBoss: false,
        xPct: 12,
        yPct: 40,
        staminaCost: 7,
        recommendedPower: 4600,
        starTurnLimit: 9,
        storyIntro: [
          { speaker: 'Ryuki', role: 'HERO', text: 'กระจกทุกบานกำลังสั่นสะเทือน! ถ้าไม่หยุดต้นตอ โลกจริงกับโลกกระจกจะชนกันแน่!' },
        ],
        enemies: [
          makeEnemy('s21-a', 'Worm Striker', 'worm-monster', 13, 'Wind', 2150, 188, 78, 118, 'Clock Slash', 1.45),
          makeEnemy('s21-b', 'Shocker Mirror', 'shocker-combatman-variant', 13, 'Shadow', 2000, 180, 74, 112, 'Mirror Rush', 1.4),
        ],
        firstClearRewards: { gold: 2100, exp: 1600, gems: 80, commanderExp: 145, gearAlloy: 5 },
        repeatRewards: { gold: 880, exp: 650, gems: 0, commanderExp: 75, gearAlloy: 3 },
      },
      {
        id: 'story-2-2',
        episodeId: 'ep-2',
        index: 1,
        code: '2-2',
        name: 'ทางแยกไร้เงาสะท้อน',
        thSubtitle: 'ภาพลวงตาทำให้การโจมตีช้าลง ต้องคุมจังหวะให้แม่นยำ',
        isBoss: false,
        xPct: 28,
        yPct: 70,
        staminaCost: 7,
        recommendedPower: 5200,
        starTurnLimit: 9,
        storyIntro: [
          { speaker: 'ผู้บัญชาการ', role: 'ALLY', text: 'ศัตรูในเขตนี้เร็วมาก เน้นอัป SPD หรือใช้บัฟทีมเพื่อชิงจังหวะก่อน!' },
        ],
        enemies: [
          makeEnemy('s22-a', 'Worm Speedster', 'worm-monster', 15, 'Wind', 2400, 204, 82, 126, 'Hyper Dash', 1.48),
          makeEnemy('s22-b', 'Orphnoch Guard', 'orphnoch-monster', 15, 'Earth', 2600, 198, 92, 108, 'Iron Lance', 1.42),
        ],
        firstClearRewards: { gold: 2400, exp: 1800, gems: 80, commanderExp: 155, skillModule: 3, relicDropChance: 0.5, relicRarity: 'SR' },
        repeatRewards: { gold: 980, exp: 720, gems: 0, commanderExp: 80, skillModule: 1 },
      },
      {
        id: 'story-2-3',
        episodeId: 'ep-2',
        index: 2,
        code: '2-3',
        name: 'ผู้พิทักษ์กระจกสีเงิน',
        thSubtitle: 'มินิบอส · Kamen Rider Horobi ดักซุ่มกลางโถง',
        isBoss: false,
        isMiniBoss: true,
        xPct: 44,
        yPct: 34,
        staminaCost: 8,
        recommendedPower: 5900,
        starTurnLimit: 10,
        storyIntro: [
          { speaker: 'Horobi', role: 'BOSS', text: 'มนุษยชาติคือความผิดพลาดตามเจตจำนงของ Ark… และข้าจะลบพวกเจ้าที่นี่' },
        ],
        enemies: [
          makeEnemy('s23-a', 'Worm Escort', 'worm-monster', 16, 'Wind', 2350, 205, 86, 124, 'Clock Cut', 1.45),
          makeEnemy('s23-b', 'Kamen Rider Horobi', 'kamen-rider-horobi', 18, 'Shadow', 4250, 248, 106, 128, 'Sting Dystopia', 1.65, true),
        ],
        firstClearRewards: { gold: 2900, exp: 2200, gems: 100, commanderExp: 175, coreCrystal: 4, relicDropChance: 0.75, relicRarity: 'SR' },
        repeatRewards: { gold: 1120, exp: 840, gems: 0, commanderExp: 88, coreCrystal: 2 },
      },
      {
        id: 'story-2-4',
        episodeId: 'ep-2',
        index: 3,
        code: '2-4',
        name: 'สะพานแก้วแตกสลาย',
        thSubtitle: 'คลื่นพลังงานจากการปะทะทำให้เขาวงกตเริ่มพังทลาย',
        isBoss: false,
        xPct: 60,
        yPct: 66,
        staminaCost: 8,
        recommendedPower: 6600,
        starTurnLimit: 10,
        storyIntro: [
          { speaker: 'Kabuto', role: 'HERO', text: 'คุณย่าเคยพูดไว้ว่า… ผู้ที่เดินบนเส้นทางแห่งสวรรค์ จะเป็นผู้ควบคุมทุกอย่างได้เอง!' },
        ],
        enemies: [
          makeEnemy('s24-a', 'Dopant Striker', 'dopant-monster', 19, 'Psychic', 2950, 224, 104, 118, 'Memory Surge', 1.5),
          makeEnemy('s24-b', 'Deadman Zealot', 'deadman-monster', 19, 'Shadow', 2850, 232, 96, 120, 'Vistamp Burst', 1.52),
        ],
        firstClearRewards: { gold: 3200, exp: 2400, gems: 90, commanderExp: 180, gearAlloy: 6, relicRemains: 20 },
        repeatRewards: { gold: 1200, exp: 880, gems: 0, commanderExp: 90, gearAlloy: 3 },
      },
      {
        id: 'story-2-5',
        episodeId: 'ep-2',
        index: 4,
        code: '2-5',
        name: 'หลุมเวลาไร้จุดจบ',
        thSubtitle: 'เศษซากจากหลายยุคสมัยลอยเคว้งรอบทางสู่บอส',
        isBoss: false,
        xPct: 74,
        yPct: 38,
        staminaCost: 8,
        recommendedPower: 7400,
        starTurnLimit: 10,
        storyIntro: [
          { speaker: 'ผู้บัญชาการ', role: 'ALLY', text: 'ตรวจพบสัญญาณหยุดเวลาข้างหน้า! เตรียมสกิลลบล้างหรือ Burst ให้พร้อม!' },
        ],
        enemies: [
          makeEnemy('s25-a', 'Ghost Wraith', 'ghost-cloak-monster', 20, 'Shadow', 3200, 240, 104, 124, 'Phantom Curse', 1.55),
          makeEnemy('s25-b', 'Greeed Sentinel', 'greeed-boss', 21, 'Wind', 3550, 248, 110, 122, 'Medal Ripper', 1.55),
        ],
        firstClearRewards: { gold: 3500, exp: 2700, gems: 100, commanderExp: 195, skillModule: 4, coreCrystal: 3 },
        repeatRewards: { gold: 1320, exp: 960, gems: 0, commanderExp: 95, skillModule: 2 },
      },
      {
        id: 'story-2-6',
        episodeId: 'ep-2',
        index: 5,
        code: '2-6',
        name: 'ผู้คุมกาลเวลา Cronus',
        thSubtitle: 'BOSS · ฝ่าพลัง PAUSE ของ Kamen Rider Cronus',
        isBoss: true,
        xPct: 88,
        yPct: 60,
        staminaCost: 9,
        recommendedPower: 8400,
        starTurnLimit: 12,
        storyIntro: [
          { speaker: 'Cronus', role: 'BOSS', text: 'PAUSE! เกมนี้จบลงแล้ว พวกแกเป็นได้แค่ข้อมูลที่ถูกคัดออก!' },
          { speaker: 'Kabuto', role: 'HERO', text: 'ความเร็วนั้น… ยังช้าเกินไปที่จะหยุดพวกเรา!' },
        ],
        enemies: [
          makeEnemy('s26-a', 'Worm Overlord', 'worm-monster', 21, 'Wind', 3100, 238, 104, 130, 'Clock Overdrive', 1.5),
          makeEnemy('s26-b', 'Kamen Rider Cronus', 'kamen-rider-cronus', 24, 'Wind', 6800, 315, 135, 138, 'Pause Critical Crews', 1.85, true),
        ],
        firstClearRewards: { gold: 4800, exp: 3600, gems: 200, commanderExp: 260, coreCrystal: 6, skillModule: 5, relicDropChance: 1.0, relicRarity: 'SSR' },
        repeatRewards: { gold: 1650, exp: 1200, gems: 0, commanderExp: 110, coreCrystal: 2, relicRemains: 15, relicDropChance: 0.45, relicRarity: 'SR' },
      },
    ],
  },
  {
    id: 'ep-3',
    order: 3,
    title: 'Fuuto & Helheim',
    thTitle: 'ตอนที่ 3 · ลมแห่งฟูโตะและป่าต้องห้าม',
    eraTag: 'W & GAIM',
    summary: 'รอยแยกป่า Helheim แผ่ลามเข้าสู่เมืองฟูโตะ ไรเดอร์รุ่นใหม่ต้องร่วมมือกันยับยั้งการกลืนกินของเมล็ดพันธุ์ต้องห้าม',
    backgroundImage: STAGE_BACKGROUNDS.helheimForest,
    accentClass: 'from-emerald-600/30 to-teal-950/45',
    chests: [
      {
        id: 'c1',
        starsRequired: 6,
        label: '6★',
        rewards: { gems: 200, gold: 6000, coreCrystal: 8, relicRemains: 45 },
      },
      {
        id: 'c2',
        starsRequired: 12,
        label: '12★',
        rewards: { gems: 320, gold: 9500, skillModule: 8, gearAlloy: 14, relicRarity: 'SSR' },
      },
      {
        id: 'c3',
        starsRequired: 18,
        label: '18★',
        rewards: { gems: 520, gold: 15000, coreCrystal: 12, formCatalyst: 1, selfModelingResin: 1 },
      },
    ],
    stages: [
      {
        id: 'story-3-1',
        episodeId: 'ep-3',
        index: 0,
        code: '3-1',
        name: 'สายลมที่เปลี่ยนทิศ',
        thSubtitle: 'เถาวัลย์ประหลาดงอกขึ้นกลางหอคอยกังหันลม',
        isBoss: false,
        xPct: 12,
        yPct: 62,
        staminaCost: 8,
        recommendedPower: 9400,
        starTurnLimit: 10,
        storyIntro: [
          { speaker: 'W', role: 'HERO', text: 'เอาล่ะ มานับความผิดของแกกันเลย! ป่าแห่งนี้ไม่ควรอยู่ที่นี่!' },
        ],
        enemies: [
          makeEnemy('s31-a', 'Jyamato Stalker', 'jyamato-monster', 26, 'Earth', 4400, 290, 128, 124, 'Thorn Lash', 1.5),
          makeEnemy('s31-b', 'Dopant Enforcer', 'dopant-monster', 26, 'Psychic', 4200, 282, 134, 120, 'Memory Pulse', 1.48),
        ],
        firstClearRewards: { gold: 3800, exp: 3000, gems: 100, commanderExp: 210, gearAlloy: 8 },
        repeatRewards: { gold: 1500, exp: 1100, gems: 0, commanderExp: 100, gearAlloy: 4 },
      },
      {
        id: 'story-3-2',
        episodeId: 'ep-3',
        index: 1,
        code: '3-2',
        name: 'เงาใต้ร่มไม้สีเลือด',
        thSubtitle: 'ศัตรูซุ่มโจมตีจากทุกทิศทางพร้อมพลังฟื้นฟู',
        isBoss: false,
        xPct: 28,
        yPct: 36,
        staminaCost: 8,
        recommendedPower: 10600,
        starTurnLimit: 10,
        storyIntro: [
          { speaker: 'Gaim', role: 'HERO', text: 'ที่นี่แหละเวทีของฉัน! อย่าปล่อยให้ผลไม้ต้องห้ามหลุดไปถึงเมืองเด็ดขาด!' },
        ],
        enemies: [
          makeEnemy('s32-a', 'Smash Crusher', 'smash-monster', 28, 'Earth', 5100, 315, 140, 118, 'Nebula Punch', 1.55),
          makeEnemy('s32-b', 'Jyamato Ravager', 'jyamato-monster', 28, 'Earth', 4850, 325, 132, 126, 'Root Impale', 1.55),
        ],
        firstClearRewards: { gold: 4200, exp: 3400, gems: 110, commanderExp: 225, skillModule: 5, relicDropChance: 0.65, relicRarity: 'SSR' },
        repeatRewards: { gold: 1650, exp: 1250, gems: 0, commanderExp: 108, skillModule: 2 },
      },
      {
        id: 'story-3-3',
        episodeId: 'ep-3',
        index: 2,
        code: '3-3',
        name: 'นักรบแห่งเหรียญโลภ',
        thSubtitle: 'มินิบอส · Greeed Overlord ปรากฏตัวกลางป่า',
        isBoss: false,
        isMiniBoss: true,
        xPct: 44,
        yPct: 68,
        staminaCost: 9,
        recommendedPower: 11800,
        starTurnLimit: 11,
        storyIntro: [
          { speaker: 'Greeed', role: 'BOSS', text: 'พลังของป่าต้องห้าม… ทั้งหมดนั่นจะเป็นอาหารให้ Core Medal ของข้า!' },
        ],
        enemies: [
          makeEnemy('s33-a', 'Deadman Guard', 'deadman-monster', 29, 'Shadow', 4900, 320, 138, 124, 'Stamp Burst', 1.52),
          makeEnemy('s33-b', 'Greeed Overlord', 'greeed-boss', 31, 'Wind', 8200, 378, 160, 132, 'Medal Storm', 1.75, true),
        ],
        firstClearRewards: { gold: 4900, exp: 3900, gems: 130, commanderExp: 245, coreCrystal: 5, relicRemains: 30 },
        repeatRewards: { gold: 1850, exp: 1400, gems: 0, commanderExp: 115, coreCrystal: 2 },
      },
      {
        id: 'story-3-4',
        episodeId: 'ep-3',
        index: 3,
        code: '3-4',
        name: 'คัมภีร์ที่ถูกฉีกขาด',
        thSubtitle: 'Storious เปลี่ยนบทเรื่องราวให้ป่า Helheim ขยายตัวเร็วขึ้น',
        isBoss: false,
        xPct: 60,
        yPct: 35,
        staminaCost: 9,
        recommendedPower: 13200,
        starTurnLimit: 11,
        storyIntro: [
          { speaker: 'Storious', role: 'BOSS', text: 'ตอนจบที่ข้าเขียนไว้… ช่างงดงามและสิ้นหวังเหลือเกิน!' },
        ],
        enemies: [
          makeEnemy('s34-a', 'Storious Mage', 'storious-boss', 32, 'Shadow', 6200, 368, 152, 130, 'Grimoire Ruin', 1.65),
          makeEnemy('s34-b', 'Ghost Executioner', 'ghost-cloak-monster', 32, 'Shadow', 5600, 355, 148, 132, 'Phantom Slash', 1.6),
        ],
        firstClearRewards: { gold: 5400, exp: 4300, gems: 120, commanderExp: 260, gearAlloy: 10, skillModule: 4 },
        repeatRewards: { gold: 1980, exp: 1520, gems: 0, commanderExp: 120, gearAlloy: 4, relicRemains: 10 },
      },
      {
        id: 'story-3-5',
        episodeId: 'ep-3',
        index: 4,
        code: '3-5',
        name: 'ประตูสู่รากไม้พันปี',
        thSubtitle: 'คลื่นพลังงาน Pandora รั่วไหลเข้าสู่แกนป่า',
        isBoss: false,
        xPct: 75,
        yPct: 64,
        staminaCost: 9,
        recommendedPower: 14800,
        starTurnLimit: 11,
        storyIntro: [
          { speaker: 'ผู้บัญชาการ', role: 'ALLY', text: 'สัญญาณบอสใหญ่กำลังมา! ใช้ทีมที่สมดุลทั้งดาเมจและเอาตัวรอด!' },
        ],
        enemies: [
          makeEnemy('s35-a', 'Smash Titan', 'smash-monster', 34, 'Earth', 6800, 392, 165, 128, 'Megaton Crush', 1.65),
          makeEnemy('s35-b', 'Kamen Rider Horobi', 'kamen-rider-horobi', 34, 'Shadow', 7100, 405, 162, 138, 'Sting Dystopia', 1.72),
        ],
        firstClearRewards: { gold: 5900, exp: 4800, gems: 140, commanderExp: 280, coreCrystal: 5, relicDropChance: 0.75, relicRarity: 'SSR' },
        repeatRewards: { gold: 2150, exp: 1650, gems: 0, commanderExp: 128, coreCrystal: 2 },
      },
      {
        id: 'story-3-6',
        episodeId: 'ep-3',
        index: 5,
        code: '3-6',
        name: 'งูพิษแห่งหอคอยแพนโดร่า',
        thSubtitle: 'BOSS · Evolto (Cobra Form) ผู้ชักใยอยู่เบื้องหลัง',
        isBoss: true,
        xPct: 88,
        yPct: 38,
        staminaCost: 10,
        recommendedPower: 16800,
        starTurnLimit: 13,
        storyIntro: [
          { speaker: 'Evolto', role: 'BOSS', text: 'โย่! เล่นกันสนุกดีนี่… แต่ตอนนี้ถึงเวลาที่ข้าจะกลืนกินดาวดวงนี้แล้ว!' },
          { speaker: 'Gaim', role: 'HERO', text: 'พวกเราจะไม่ยอมให้โลกนี้ตกอยู่ในมือแกแน่นอน!' },
        ],
        enemies: [
          makeEnemy('s36-a', 'Gemn Zombie', 'kamen-rider-gemn-zombie', 35, 'Shadow', 6200, 385, 155, 136, 'Critical Dead', 1.68),
          makeEnemy('s36-b', 'Evolto (Cobra Form)', 'evolto-cobra', 38, 'Shadow', 12400, 470, 192, 144, 'Evoltic Break', 1.95, true),
        ],
        firstClearRewards: { gold: 7800, exp: 6000, gems: 260, commanderExp: 350, coreCrystal: 8, skillModule: 6, relicRemains: 50, relicDropChance: 1.0, relicRarity: 'SSR' },
        repeatRewards: { gold: 2600, exp: 1950, gems: 0, commanderExp: 145, coreCrystal: 3, relicRemains: 20, relicDropChance: 0.5, relicRarity: 'SSR' },
      },
    ],
  },
  {
    id: 'ep-4',
    order: 4,
    title: 'Chronicle Paradox',
    thTitle: 'ตอนที่ 4 · ศึกตัดสินบัลลังก์แห่งกาลเวลา',
    eraTag: 'BUILD & ZI-O',
    summary: 'ทุกมิติและยุคสมัยหลอมรวมเข้าด้วยกัน ณ หอนาฬิกาของ Ohma Zi-O ศึกสุดท้ายเพื่อกำหนดอนาคตของไรเดอร์ทุกคน!',
    backgroundImage: STAGE_BACKGROUNDS.zioClock,
    accentClass: 'from-amber-500/35 to-purple-950/55',
    chests: [
      {
        id: 'c1',
        starsRequired: 6,
        label: '6★',
        rewards: { gems: 260, gold: 8500, coreCrystal: 10, relicRemains: 60 },
      },
      {
        id: 'c2',
        starsRequired: 12,
        label: '12★',
        rewards: { gems: 400, gold: 13000, skillModule: 10, formCatalyst: 1, relicRarity: 'SSR' },
      },
      {
        id: 'c3',
        starsRequired: 18,
        label: '18★',
        rewards: { gems: 700, gold: 22000, coreCrystal: 16, selfModelingResin: 1, formCatalyst: 1, relicRarity: 'UR' },
      },
    ],
    stages: [
      {
        id: 'story-4-1',
        episodeId: 'ep-4',
        index: 0,
        code: '4-1',
        name: 'รอยต่อแห่งยุคสมัย',
        thSubtitle: 'เข็มนาฬิกายักษ์เริ่มหมุนย้อนกลับ',
        isBoss: false,
        xPct: 12,
        yPct: 42,
        staminaCost: 9,
        recommendedPower: 18500,
        starTurnLimit: 11,
        storyIntro: [
          { speaker: 'Zi-O', role: 'HERO', text: 'ถ้าเราไม่หยุดหอนาฬิกานี้ ประวัติศาสตร์ของมาสค์ไรเดอร์ทุกคนจะหายไป!' },
        ],
        enemies: [
          makeEnemy('s41-a', 'Cronus Echo', 'kamen-rider-cronus', 40, 'Wind', 8200, 445, 185, 146, 'Pause Strike', 1.72),
          makeEnemy('s41-b', 'Ark Sentinel', 'kamen-rider-horobi', 40, 'Shadow', 7800, 438, 178, 142, 'Sting Break', 1.7),
        ],
        firstClearRewards: { gold: 6500, exp: 5200, gems: 150, commanderExp: 300, relicRemains: 35 },
        repeatRewards: { gold: 2400, exp: 1800, gems: 0, commanderExp: 135, gearAlloy: 6 },
      },
      {
        id: 'story-4-2',
        episodeId: 'ep-4',
        index: 1,
        code: '4-2',
        name: 'ดาต้ามรณะจากดาวเทียม',
        thSubtitle: 'ข้อมูลจาก Ark-Zero เริ่มครอบงำจิตใจไรเดอร์เงา',
        isBoss: false,
        xPct: 28,
        yPct: 70,
        staminaCost: 9,
        recommendedPower: 20500,
        starTurnLimit: 11,
        storyIntro: [
          { speaker: 'ผู้บัญชาการ', role: 'ALLY', text: 'พลังโจมตีของศัตรูสูงมาก อย่าลืมติดตั้งเซต Relic +12–15 และอัปวิจัยใน Base!' },
        ],
        enemies: [
          makeEnemy('s42-a', 'Ark-Zero Clone', 'kamen-rider-ark-zero', 42, 'Shadow', 9400, 495, 200, 150, 'All Extinction', 1.82),
          makeEnemy('s42-b', 'Dark Kiva Echo', 'dark-kiva', 42, 'Fire', 8800, 475, 192, 146, 'Wake Up III', 1.75),
        ],
        firstClearRewards: { gold: 7200, exp: 5800, gems: 160, commanderExp: 320, skillModule: 6, coreCrystal: 5 },
        repeatRewards: { gold: 2600, exp: 2000, gems: 0, commanderExp: 145, skillModule: 3 },
      },
      {
        id: 'story-4-3',
        episodeId: 'ep-4',
        index: 2,
        code: '4-3',
        name: 'ไวรัสแห่งกาลอวสาน',
        thSubtitle: 'มินิบอส · Gemn & Storious ผสานพลัง',
        isBoss: false,
        isMiniBoss: true,
        xPct: 44,
        yPct: 36,
        staminaCost: 10,
        recommendedPower: 22500,
        starTurnLimit: 12,
        storyIntro: [
          { speaker: 'Gemn', role: 'BOSS', text: 'พรสวรรค์ของฉันไม่มีวันตาย! จงเป็นส่วนหนึ่งของเกมอันสมบูรณ์แบบ!' },
        ],
        enemies: [
          makeEnemy('s43-a', 'Storious', 'storious-boss', 44, 'Shadow', 9600, 510, 208, 148, 'Story Collapse', 1.85),
          makeEnemy('s43-b', 'Gemn (Zombie Gamer)', 'kamen-rider-gemn-zombie', 45, 'Shadow', 13500, 540, 215, 154, 'Critical Dead', 1.9, true),
        ],
        firstClearRewards: { gold: 8000, exp: 6500, gems: 180, commanderExp: 345, coreCrystal: 7, relicDropChance: 0.85, relicRarity: 'UR' },
        repeatRewards: { gold: 2800, exp: 2200, gems: 0, commanderExp: 155, relicRemains: 22 },
      },
      {
        id: 'story-4-4',
        episodeId: 'ep-4',
        index: 3,
        code: '4-4',
        name: 'บันไดสู่หอคอยนิรันดร์',
        thSubtitle: 'ภาพจำลองจากศึกที่ผ่านมาเรียงรายตลอดเส้นทาง',
        isBoss: false,
        xPct: 60,
        yPct: 66,
        staminaCost: 10,
        recommendedPower: 24800,
        starTurnLimit: 12,
        storyIntro: [
          { speaker: 'Ex-Aid', role: 'HERO', text: 'ฉันจะเคลียร์ด่านนี้แบบ No Continue ให้ดู!' },
        ],
        enemies: [
          makeEnemy('s44-a', 'Evolto Phantom', 'evolto-cobra', 46, 'Shadow', 11200, 555, 224, 154, 'Cobra Break', 1.88),
          makeEnemy('s44-b', 'Shadow Moon Apex', 'shadow-moon', 46, 'Shadow', 10500, 535, 228, 150, 'Satan Saber', 1.82),
        ],
        firstClearRewards: { gold: 8800, exp: 7200, gems: 190, commanderExp: 365, gearAlloy: 14, skillModule: 6 },
        repeatRewards: { gold: 3000, exp: 2350, gems: 0, commanderExp: 162, coreCrystal: 3 },
      },
      {
        id: 'story-4-5',
        episodeId: 'ep-4',
        index: 4,
        code: '4-5',
        name: 'ประตูบัลลังก์ราชา',
        thSubtitle: 'การทดสอบสุดท้ายก่อนเผชิญหน้าจอมมาร',
        isBoss: false,
        xPct: 75,
        yPct: 36,
        staminaCost: 10,
        recommendedPower: 27500,
        starTurnLimit: 12,
        storyIntro: [
          { speaker: 'Build', role: 'HERO', text: 'กฎแห่งชัยชนะ… ถูกกำหนดไว้แล้ว! ไปคว้าอนาคตของพวกเรากัน!' },
        ],
        enemies: [
          makeEnemy('s45-a', 'Ark-Zero Core', 'kamen-rider-ark-zero', 48, 'Shadow', 12400, 585, 236, 158, 'All Extinction', 1.92),
          makeEnemy('s45-b', 'Evolto (Black Hole)', 'evolto-ultimate', 48, 'Shadow', 14200, 610, 240, 160, 'Black Hole Finish', 1.95),
        ],
        firstClearRewards: { gold: 9800, exp: 8000, gems: 220, commanderExp: 390, coreCrystal: 8, relicRemains: 60 },
        repeatRewards: { gold: 3300, exp: 2600, gems: 0, commanderExp: 175, relicRemains: 25 },
      },
      {
        id: 'story-4-6',
        episodeId: 'ep-4',
        index: 5,
        code: '4-6',
        name: 'บัลลังก์แห่ง Ohma Zi-O',
        thSubtitle: 'FINAL BOSS · โค่นจอมมารกาลเวลาเพื่อบันทึกประวัติศาสตร์บทใหม่',
        isBoss: true,
        xPct: 88,
        yPct: 58,
        staminaCost: 10,
        recommendedPower: 31000,
        starTurnLimit: 14,
        storyIntro: [
          { speaker: 'Ohma Zi-O', role: 'BOSS', text: 'จงแสดงให้ข้าเห็นสิ… ว่าพลังของพวกเจ้าคู่ควรจะแบกรับอนาคตแห่งไรเดอร์ทั้งปวงหรือไม่!' },
          { speaker: 'Zi-O', role: 'HERO', text: 'ผมไม่ได้มาเพื่อเป็นจอมมาร… ผมมาเพื่อปกป้องทุกคนที่ยืนอยู่ข้างผม!' },
        ],
        enemies: [
          makeEnemy('s46-a', 'Evolto (Black Hole)', 'evolto-ultimate', 49, 'Shadow', 13500, 595, 240, 160, 'Singularity Burst', 1.9),
          makeEnemy('s46-b', 'Ohma Zi-O · Overlord', 'ohma-zi-o', 52, 'Fire', 23500, 695, 275, 168, 'Oma Zi-O Hissatsu Geki', 2.15, true),
        ],
        firstClearRewards: { gold: 15000, exp: 12000, gems: 450, commanderExp: 520, coreCrystal: 14, skillModule: 10, relicRemains: 100, formCatalyst: 1, relicDropChance: 1.0, relicRarity: 'UR' },
        repeatRewards: { gold: 4200, exp: 3200, gems: 0, commanderExp: 210, coreCrystal: 4, relicRemains: 35, relicDropChance: 0.55, relicRarity: 'SSR' },
      },
    ],
  },
];

export const STORY_EPISODE_MAP: Record<string, StoryEpisodeDefinition> = Object.fromEntries(
  STORY_EPISODES.map((ep) => [ep.id, ep])
);

export const STORY_STAGE_MAP = Object.fromEntries(
  STORY_EPISODES.flatMap((ep) => ep.stages.map((s) => [s.id, s]))
);

export function getEpisodeStarTotals(
  stageStars: Record<string, Partial<Record<StoryDifficulty, 0 | 1 | 2 | 3>>>,
  episode: StoryEpisodeDefinition,
  difficulty: StoryDifficulty
): { earned: number; max: number } {
  const earned = episode.stages.reduce((sum, s) => sum + (stageStars[s.id]?.[difficulty] || 0), 0);
  return { earned, max: episode.stages.length * 3 };
}

export function isStoryStageUnlocked(
  stageStars: Record<string, Partial<Record<StoryDifficulty, 0 | 1 | 2 | 3>>>,
  episode: StoryEpisodeDefinition,
  stageIndex: number,
  difficulty: StoryDifficulty
): boolean {
  if (stageIndex === 0) {
    if (episode.order === 1) {
      if (difficulty === 'NORMAL') return true;
      if (difficulty === 'HARD') {
        const ep1 = STORY_EPISODE_MAP['ep-1'];
        return ep1.stages.every((s) => (stageStars[s.id]?.NORMAL || 0) > 0);
      }
      // DARK unlocks after clearing Ep.1 on HARD
      const ep1 = STORY_EPISODE_MAP['ep-1'];
      return ep1.stages.every((s) => (stageStars[s.id]?.HARD || 0) > 0);
    }
    const prevEp = STORY_EPISODES.find((e) => e.order === episode.order - 1);
    if (!prevEp) return true;
    const prevLast = prevEp.stages[prevEp.stages.length - 1];
    return (stageStars[prevLast.id]?.[difficulty] || 0) > 0;
  }
  const prevStage = episode.stages[stageIndex - 1];
  return (stageStars[prevStage.id]?.[difficulty] || 0) > 0;
}

export function getStoryStageKey(episodeId: string, difficulty: StoryDifficulty, chestId: string): string {
  return `${episodeId}:${difficulty}:${chestId}`;
}

export function computeStoryStamina(
  current: number,
  max: number,
  lastRegenAt: number,
  now = Date.now()
): { stamina: number; lastStaminaRegenAt: number; nextRegenSec: number } {
  if (current >= max) {
    return { stamina: current, lastStaminaRegenAt: now, nextRegenSec: 0 };
  }
  const elapsed = Math.max(0, now - lastRegenAt);
  const gained = Math.floor(elapsed / STORY_STAMINA_REGEN_MS);
  if (gained <= 0) {
    const nextRegenSec = Math.ceil((STORY_STAMINA_REGEN_MS - elapsed) / 1000);
    return { stamina: current, lastStaminaRegenAt: lastRegenAt, nextRegenSec };
  }
  const nextStamina = Math.min(max, current + gained);
  const nextRegenAt = nextStamina >= max ? now : lastRegenAt + gained * STORY_STAMINA_REGEN_MS;
  const rem = nextStamina >= max ? 0 : Math.ceil((STORY_STAMINA_REGEN_MS - (now - nextRegenAt)) / 1000);
  return { stamina: nextStamina, lastStaminaRegenAt: nextRegenAt, nextRegenSec: rem };
}

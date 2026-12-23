import relic01Kuuga from '../assets/relics/01_kuuga.png';
import relic02Agito from '../assets/relics/02_agito.png';
import relic03Ryuki from '../assets/relics/03_ryuki.png';
import relic04Faiz from '../assets/relics/04_faiz.png';
import relic05Blade from '../assets/relics/05_blade.png';
import relic06Hibiki from '../assets/relics/06_hibiki.png';
import relic07Kabuto from '../assets/relics/07_kabuto.png';
import relic08Deno from '../assets/relics/08_deno.png';
import relic09Kiva from '../assets/relics/09_kiva.png';
import relic10Decade from '../assets/relics/10_decade.png';
import relic11W from '../assets/relics/11_w.png';
import relic12Ooo from '../assets/relics/12_ooo.png';
import relic13Fourze from '../assets/relics/13_fourze.png';
import relic14Wizard from '../assets/relics/14_wizard.png';
import relic15Gaim from '../assets/relics/15_gaim.png';
import relic16Drive from '../assets/relics/16_drive.png';
import relic17Ghost from '../assets/relics/17_ghost.png';
import relic18Exaid from '../assets/relics/18_exaid.png';
import relic19Build from '../assets/relics/19_build.png';
import relic20Zio from '../assets/relics/20_zio.png';
import {
  EquipSlot,
  EquipmentItem,
  Rarity,
  RelicSetBonusStats,
  RelicSetDefinition,
  RelicSetId,
  RelicStatKey,
  RelicStatRoll,
  RiderRole,
} from '../types/game';
import { isRelicSetLocked } from './contentLocks';

export const SECRET_RAID_DROP_RATE = 0.00002; // 0.002% Raid Boss exclusive drop chance

export const RELIC_SLOT_META: Record<
  EquipSlot,
  { hsrName: string; riderPart: string; shortLabel: string; thLabel: string }
> = {
  helm: { hsrName: 'Head', riderPart: 'หัว · หมวกไรเดอร์', shortLabel: 'HEAD', thLabel: 'หัว' },
  weapon: { hsrName: 'Gloves', riderPart: 'ถุงมือ · เกราะแขน', shortLabel: 'GLOVE', thLabel: 'ถุงมือ' },
  armor: { hsrName: 'Armor', riderPart: 'ชุด · เกราะอก & เข็มขัด', shortLabel: 'ARMOR', thLabel: 'ชุด' },
  relic: { hsrName: 'Boots', riderPart: 'รองเท้า · สนับแข้ง', shortLabel: 'BOOTS', thLabel: 'รองเท้า' },
};

/**
 * Direct mapping between each Rider (PR-xxx) and their matching Relic Set.
 * So players always know immediately which Relic set belongs on which Rider.
 */
export const RIDER_SIGNATURE_SET_MAP: Record<string, RelicSetId> = {
  'PR-001': 'kuuga-arcle',
  'PR-002': 'agito-flame',
  'PR-015': 'ryuki-dragvisor',
  'PR-013': 'faiz-smartbrain',
  'PR-006': 'blade-rouzer',
  'PR-004': 'hibiki-ongekibou',
  'PR-009': 'kabuto-zecter',
  'PR-014': 'deno-dengasher',
  'PR-007': 'kiva-zanvat',
  'PR-011': 'decade-booker',
  'PR-016': 'w-trigger',
  'PR-005': 'ooo-medajalibur',
  'PR-010': 'fourze-barizun',
  'PR-017': 'wizard-swordgun',
  'PR-012': 'gaim-musou',
  'PR-008': 'drive-handle',
  'PR-018': 'ghost-gangun',
  'PR-020': 'exaid-gashacon',
  'PR-020M': 'hypermuteki-golden',
  'PR-019': 'build-pandora',
  'PR-003': 'zio-chronicle',
  'PR-L01': 'zeztz-dream',
  'PR-M01': 'rid-breaker',
  'PR-M02': 'mao-crystal',
  'PR-R01': 'zeroone-rising',
  'PR-R02': 'saber-rekka',
  'PR-R03': 'revi-vistamp',
  'PR-R04': 'geats-desire',
  'PR-R05': 'gotchard-alchemy',
  'PR-R06': 'gavv-gochizo',
  'PR-R07': 'myth-chronicle',
};

export const SET_SIGNATURE_RIDER_LABEL: Record<RelicSetId, string> = {
  'kuuga-arcle': 'Kuuga',
  'agito-flame': 'Agito',
  'ryuki-dragvisor': 'Ryuki',
  'faiz-smartbrain': 'Faiz',
  'blade-rouzer': 'Blade',
  'hibiki-ongekibou': 'Hibiki',
  'kabuto-zecter': 'Kabuto',
  'deno-dengasher': 'Den-O',
  'kiva-zanvat': 'Kiva',
  'decade-booker': 'Decade',
  'w-trigger': 'W',
  'ooo-medajalibur': 'OOO',
  'fourze-barizun': 'Fourze',
  'wizard-swordgun': 'Wizard',
  'gaim-musou': 'Gaim',
  'drive-handle': 'Drive',
  'ghost-gangun': 'Ghost',
  'exaid-gashacon': 'Ex-Aid',
  'build-pandora': 'Build',
  'zio-chronicle': 'Zi-O',
  'geats-desire': 'Geats',
  'hypermuteki-golden': 'Hyper Muteki',
  'mao-crystal': 'Mao (Cristal)',
  'zeroone-rising': 'Zero-One',
  'myth-chronicle': 'My-th',
  'zeztz-dream': 'Zeztz',
  'rid-breaker': 'RID',
  'saber-rekka': 'Saber',
  'revi-vistamp': 'Revi',
  'gavv-gochizo': 'Gavv',
  'gotchard-alchemy': 'Gotchard',
  'evolto-blackhole': 'ทุกไรเดอร์ (Secret)',
};

export function getSignatureSetIdForChar(charId?: string | null): RelicSetId | null {
  if (!charId) return null;
  return RIDER_SIGNATURE_SET_MAP[charId] || null;
}

export function isRelicMatchingRider(setId?: RelicSetId | null, charId?: string | null): boolean {
  if (!setId || !charId) return false;
  if (setId === 'evolto-blackhole') return true;
  return RIDER_SIGNATURE_SET_MAP[charId] === setId;
}

export function getSignatureRiderLabel(setId?: RelicSetId | null): string {
  if (!setId) return 'ทุกไรเดอร์';
  return SET_SIGNATURE_RIDER_LABEL[setId] || 'ทุกไรเดอร์';
}

export const RELIC_STAT_LABELS: Record<RelicStatKey, { label: string; isPct: boolean }> = {
  HP: { label: 'HP', isPct: false },
  ATK: { label: 'ATK', isPct: false },
  DEF: { label: 'DEF', isPct: false },
  SPD: { label: 'SPD', isPct: false },
  HP_PCT: { label: 'HP%', isPct: true },
  ATK_PCT: { label: 'ATK%', isPct: true },
  DEF_PCT: { label: 'DEF%', isPct: true },
  CRIT_RATE: { label: 'CRIT Rate', isPct: true },
  CRIT_DMG: { label: 'CRIT DMG', isPct: true },
};

export function formatRelicStatValue(stat: RelicStatRoll): string {
  const meta = RELIC_STAT_LABELS[stat.key];
  return meta.isPct ? `+${stat.value}%` : `+${stat.value}`;
}

export const RELIC_SETS: RelicSetDefinition[] = [
  // ================= ROW 1 (1..5): Kuuga, Agito, Ryuki, Faiz, Blade =================
  {
    id: 'kuuga-arcle',
    codexNumber: 1,
    tierRarity: 'UR',
    name: 'Linto Arcle Heritage',
    riderSeries: '1. คูกะ (Kuuga)',
    weaponSummary: 'Titan Sword & Dragon Rod',
    iconUrl: relic01Kuuga,
    accentColor: 'text-rose-300 border-rose-500/60',
    twoPieceDesc: 'ATK +10% · ดาเมจสวนกลับ (Counter) +15%',
    fourPieceDesc: 'โจมตีศัตรูที่ติด Burn หรือลดเกราะ สร้างดาเมจเสริม 25% ของ ATK (1 ครั้ง/เทิร์น)',
    twoPieceBonus: { atkPct: 10, counterDmgPct: 15 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Amadam Horn Visor', lore: 'หน้ากากจารึกลินโตะที่ปลุกพลังจิตวิญญาณนักรบโบราณ' },
      weapon: {
        name: 'Titan Sword & Dragon Rod',
        lore: 'ไม่มีอาวุธตายตัวในร่างตั้งต้น (Mighty Form) เน้นต่อสู้มือเปล่า แต่เปลี่ยนวัตถุรอบตัวเป็นดาบไททันซอร์ด (Titan Sword) หรือกระบองดราก้อนร็อด (Dragon Rod) ได้เมื่อเปลี่ยนร่าง',
      },
      armor: { name: 'Linto Arcle Chestplate', lore: 'เกราะอกสีแดงเพลิงที่วิวัฒนาการตามพลังใจ' },
      relic: { name: 'Mighty Kick Greaves', lore: 'สนับแข้งปลดปล่อยคลื่นความร้อนปิดฉากศัตรู' },
    },
  },
  {
    id: 'agito-flame',
    codexNumber: 2,
    tierRarity: 'UR',
    name: 'Alter Ring Awakening',
    riderSeries: '2. อากิโตะ (Agito)',
    weaponSummary: 'Flame Saber & Storm Halberd',
    iconUrl: relic02Agito,
    accentColor: 'text-amber-300 border-amber-500/60',
    twoPieceDesc: 'ATK +10% · เกจพลังงานเริ่มต้น +10%',
    fourPieceDesc: 'เมื่อได้รับ Rider Power Up หรือ Stat Buff จะเพิ่ม Critical Damage +20% (2 เทิร์น)',
    twoPieceBonus: { atkPct: 10, startEnergy: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Cross Horn Crest', lore: 'เขาแห่งแสงสีทองที่กางออกเมื่อปลดปล่อยพลังอากิโตะเต็มพิกัด' },
      weapon: {
        name: 'Flame Saber & Storm Halberd',
        lore: 'เน้นสู้มือเปล่าในร่างกราวด์ (Ground Form) แต่มีอาวุธอย่าง ดาบเฟลมเซเบอร์ (Flame Saber) และ ง้าวสตอร์มฮัลเบิร์ด (Storm Halberd) เมื่อเปลี่ยนร่าง',
      },
      armor: { name: 'Trinity Dragon Plate', lore: 'เกราะทองคำสามพลังรวมอัคคี วายุ และปฐพี' },
      relic: { name: 'Ground Rider Sabatons', lore: 'สนับเท้าถ่ายทอดคลื่นพลังแสงปิดบัญชีอันโนน' },
    },
  },
  {
    id: 'ryuki-dragvisor',
    codexNumber: 3,
    tierRarity: 'R',
    name: 'Mirror World Contract',
    riderSeries: '3. ริวคิ (Ryuki)',
    weaponSummary: 'Dragvisor & Drag Saber',
    iconUrl: relic03Ryuki,
    accentColor: 'text-orange-300 border-orange-500/60',
    twoPieceDesc: 'MAX HP +12% · ดาเมจต่อเป้าหมายติด Burn +10%',
    fourPieceDesc: 'เมื่อดึงเป้า (Taunt) หรือมีโล่ ลดดาเมจที่ได้รับอีก 10% (1 เทิร์น)',
    twoPieceBonus: { hpPct: 12, burnDmgPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Dragreder Mask Grid', lore: 'ตะแกรงเหล็กหน้ากากมังกรที่สะท้อนเงาจากโลกกระจก' },
      weapon: {
        name: 'Dragvisor & Drag Saber',
        lore: 'ดรากไวเซอร์ (Dragvisor) อุปกรณ์สวมข้อมือหัวมังกรสำหรับใส่ Advent Card และเรียกอาวุธอย่างดาบ ดรากเซเบอร์ (Drag Saber)',
      },
      armor: { name: 'V-Buckle Mirror Coat', lore: 'เกราะอกทำสัญญามังกรแดงทนทานต่อเปลวเพลิง' },
      relic: { name: 'Dragon Claw Greaves', lore: 'สนับแข้งเร่งแรงส่งสำหรับท่า Dragon Rider Kick' },
    },
  },
  {
    id: 'faiz-smartbrain',
    codexNumber: 4,
    tierRarity: 'SR',
    name: 'Photon Blood Circuit',
    riderSeries: '4. ไฟซ์ (Faiz)',
    weaponSummary: 'Faiz Edge & Faiz Phone',
    iconUrl: relic04Faiz,
    accentColor: 'text-red-300 border-red-500/60',
    twoPieceDesc: 'SPD +8% · ดาเมจต่อเป้าหมายติดมาร์ก/ดีบัฟ +10%',
    fourPieceDesc: 'เมื่อใช้สกิลเร่ง SPD หรือโจมตีเป้าหมายติดมาร์ก เพิ่ม CRIT Rate +12% (1 เทิร์น)',
    twoPieceBonus: { spdPct: 8, debuffedDmgPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Faiz Pointer Visor', lore: 'เลนส์สายตาโฟตอนล็อกเป้า Crimson Smash อย่างแม่นยำ' },
      weapon: {
        name: 'Faiz Edge & Faiz Phone',
        lore: 'ไฟซ์เอดจ์ (Faiz Edge) ดาบเลเซอร์สีแดงที่ถอดมาจากแฮนด์มอเตอร์ไซค์ และ ไฟซ์โฟน (Faiz Phone) ที่แปลงเป็นปืน Phone Blaster ได้',
      },
      armor: { name: 'Smart Brain Photon Suit', lore: 'ท่อไหลเวียน Photon Blood เพิ่มความอึดให้เกราะ' },
      relic: { name: 'Exceed Axel Greaves', lore: 'ส้นเท้าติดพอยน์เตอร์เจาะทะลุเกราะออร์เฟนอค' },
    },
  },
  {
    id: 'blade-rouzer',
    codexNumber: 5,
    tierRarity: 'SSR',
    name: 'Royal Spade Rouzer',
    riderSeries: '5. เบลด (Blade)',
    weaponSummary: 'Blay Rouzer',
    iconUrl: relic05Blade,
    accentColor: 'text-blue-300 border-blue-500/60',
    twoPieceDesc: 'ATK +10% · ดาเมจต่อเป้าหมายติดดีบัฟ +12%',
    fourPieceDesc: 'Basic/Active ใส่เป้าหมายติดดีบัฟ ลด DEF เพิ่มอีก 8% (1 เทิร์น, ไม่ซ้อนทับ)',
    twoPieceBonus: { atkPct: 10, debuffedDmgPct: 12 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Hercules Spade Helm', lore: 'หน้ากากด้วงกว่างโพดำแห่งองค์กร BOARD' },
      weapon: {
        name: 'Blay Rouzer',
        lore: 'เบลย์เร้าเซอร์ (Blay Rouzer) ดาบประจำตัวที่ใช้รูดการ์ดอันเดด (Rouse Card) เพื่อปลดปล่อยคอมโบสายฟ้าและพลังผนึก',
      },
      armor: { name: 'King Form Royal Plate', lore: 'เกราะอกลายโพดำทองคำที่ผสานพลัง 13 อันเดด' },
      relic: { name: 'Lightning Sonic Boots', lore: 'รองเท้าเร่งความเร็วสายฟ้าทะลวงศัตรู' },
    },
  },

  // ================= ROW 2 (6..10): Hibiki, Kabuto, Den-O, Kiva, Decade =================
  {
    id: 'hibiki-ongekibou',
    codexNumber: 6,
    tierRarity: 'SSR',
    name: 'Ongeki Flame Rhythm',
    riderSeries: '6. ฮิบิกิ (Hibiki)',
    weaponSummary: 'Ongekibou Rekka',
    iconUrl: relic06Hibiki,
    accentColor: 'text-purple-300 border-purple-500/60',
    twoPieceDesc: 'Regen / HoT +15% · MAX HP +10%',
    fourPieceDesc: 'เมื่อเริ่มเทิร์นหากมีบัฟ Regen ฟื้นฟู HP พันธมิตรที่ HP ต่ำสุด 6% MAX HP',
    twoPieceBonus: { regenEffPct: 15, hpPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Oni Crimson Mask', lore: 'หน้ากากอสูรเสียงพิสุทธิ์ที่ฝึกฝนจนกล้ามเนื้อแกร่งดุจเหล็กกล้า' },
      weapon: {
        name: 'Ongekibou Rekka',
        lore: 'องเงคิโบ เรกกะ (Ongekibou Rekka) คู่ไม้กลองตีอสูรที่ปลายติดไฟเพลิงบริสุทธิ์สำหรับตีจังหวะ Ongeki Strike',
      },
      armor: { name: 'Maziora Demon Armor', lore: 'เกราะสีม่วงเหลือบแดงสะท้อนแสงแห่งนักรบอสูรทาเคชิ' },
      relic: { name: 'Kurenai Stride Greaves', lore: 'เกราะขาเร่งจังหวะกลองศึกปะทุเปลวเพลิง' },
    },
  },
  {
    id: 'kabuto-zecter',
    codexNumber: 7,
    tierRarity: 'SR',
    name: 'Hyper Clock Zecter',
    riderSeries: '7. คาบูโตะ (Kabuto)',
    weaponSummary: 'Kabuto Kunai Gun',
    iconUrl: relic07Kabuto,
    accentColor: 'text-sky-300 border-sky-500/60',
    twoPieceDesc: 'SPD +10% · โอกาสได้ AP โบนัส +10%',
    fourPieceDesc: 'เมื่อเร่ง Action Order ให้ทีม เพิ่ม ATK ผู้สวมใส่ +10% (1 เทิร์น)',
    twoPieceBonus: { spdPct: 10, bonusApChancePct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Kabuto Horn Crown', lore: 'เขาด้วงทองคำความไวแสงที่ตรวจจับคลื่นทาเคียน' },
      weapon: {
        name: 'Kabuto Kunai Gun',
        lore: 'คาบูโตะ คุไนกัน (Kabuto Kunai Gun) อาวุธอเนกประสงค์ที่เปลี่ยนเป็นได้ทั้งโหมดปืน มีดสั้นคุไน และขวานจู่โจม',
      },
      armor: { name: 'Tachyon Alloy Shell', lore: 'เกราะโลหะทนแรงเสียดสีในห้วงเวลาหยุดนิ่ง' },
      relic: { name: 'Hyper Clock-Up Boots', lore: 'รองเท้าเร่งความเร็วชิงเปิดเทิร์นก่อนศัตรู' },
    },
  },
  {
    id: 'deno-dengasher',
    codexNumber: 8,
    tierRarity: 'SR',
    name: 'DenLiner Time Express',
    riderSeries: '8. เดนโอ (Den-O)',
    weaponSummary: 'Dengasher',
    iconUrl: relic08Deno,
    accentColor: 'text-rose-300 border-rose-400/60',
    twoPieceDesc: 'เกจพลังงานเริ่มต้น +10% · ATK +8%',
    fourPieceDesc: 'เมื่อใช้ Active Skill เพิ่มเกจพลังงานให้เพื่อนที่มีเกจน้อยสุด +8% (CD 2 เทิร์น)',
    twoPieceBonus: { startEnergy: 10, atkPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Peach Visor Express', lore: 'หน้ากากรางรถไฟกาลเวลาของโมโมทารอสและผองเพื่อนอิมาจิน' },
      weapon: {
        name: 'Dengasher',
        lore: 'เดนกัชเชอร์ (Dengasher) อาวุธที่ถอดประกอบจากหัวเข็มขัดเปลี่ยนโหมดได้ 4 รูปแบบ ทั้งดาบ ปืน ขวาน และเบ็ดตกปลา',
      },
      armor: { name: 'DenLiner Aura Suit', lore: 'เกราะรถด่วนข้ามกาลเวลาปรับโหมดตามอิมาจินที่สิงสถิต' },
      relic: { name: 'Full Charge Track Boots', lore: 'รองเท้าพุ่งทะยานปิดฉากด้วย Extreme Slash' },
    },
  },
  {
    id: 'kiva-zanvat',
    codexNumber: 9,
    tierRarity: 'SSR',
    name: 'Fangire Emperor Blood',
    riderSeries: '9. คิบะ (Kiva)',
    weaponSummary: 'Zanvat Sword',
    iconUrl: relic09Kiva,
    accentColor: 'text-amber-300 border-rose-500/60',
    twoPieceDesc: 'CRIT Rate +10% · Lifesteal +8%',
    fourPieceDesc: 'เมื่อโจมตีเป้าหมายติดสถานะผิดปกติ ฟื้นเกจพลังงาน +6% (1 ครั้ง/เทิร์น)',
    twoPieceBonus: { critRatePct: 10, lifestealPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Kivat Bat Crown', lore: 'หน้ากากราชาแวมไพร์ส่องแสงสีทองยามคืนเดือนเพ็ญ' },
      weapon: {
        name: 'Zanvat Sword',
        lore: 'เน้นการเตะเป็นหลักในร่างปกติ แต่มีอาวุธเสริมระดับจักรพรรดิคือ ดาบซันแบทซอร์ด (Zanvat Sword) หรืออาวุธจากอสูรทั้ง 3 (ดาบการูลู, ปืนแบชเชอร์, ค้อนโดกกะ)',
      },
      armor: { name: 'Catena Chain Chestplate', lore: 'เกราะโซ่ผนึกพลังแวมไพร์แห่งปราสาทดราก้อน' },
      relic: { name: 'Darkness Moon Break Greaves', lore: 'สนับแข้งปลดโซ่ Hell’s Gate เตะทำลายล้างท่า Wake Up' },
    },
  },
  {
    id: 'decade-booker',
    codexNumber: 10,
    tierRarity: 'SR',
    name: 'Dimensional Destroyer',
    riderSeries: '10. ดีเคด (Decade)',
    weaponSummary: 'Ride Booker',
    iconUrl: relic10Decade,
    accentColor: 'text-fuchsia-300 border-fuchsia-500/60',
    twoPieceDesc: 'Effect RES +12% · ATK +8%',
    fourPieceDesc: 'เมื่อลบบัฟศัตรูหรือกระจายบัฟ เพิ่มต้านทานสถานะทั้งทีม +8% (1 เทิร์น)',
    twoPieceBonus: { effectResPct: 12, atkPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Barcode Dimensional Mask', lore: 'หน้ากากบาร์โค้ดมาเจนต้าผู้เดินทางข้าม 9 โลกคู่ขนาน' },
      weapon: {
        name: 'Ride Booker',
        lore: 'ไรด์บุ๊กเกอร์ (Ride Booker) กล่องเก็บ Rider Card ประจำตัวที่กางออกเป็นได้ทั้งโหมดดาบและโหมดปืน',
      },
      armor: { name: 'Decadriver Magenta Plate', lore: 'เกราะผู้ทำลายล้างที่เรียกการ์ดไรเดอร์ทุกยุคมาใช้ได้' },
      relic: { name: 'Dimension Kick Greaves', lore: 'สนับแข้งเรียงแถวการ์ดมิติทะลวงศัตรูเป็นเส้นตรง' },
    },
  },

  // ================= ROW 3 (11..15): W, OOO, Fourze, Wizard, Gaim =================
  {
    id: 'w-trigger',
    codexNumber: 11,
    tierRarity: 'R',
    name: 'Gaia Memory Twin',
    riderSeries: '11. ดับเบิล (W)',
    weaponSummary: 'Metal Shaft & Trigger Magnum',
    iconUrl: relic11W,
    accentColor: 'text-emerald-300 border-emerald-500/60',
    twoPieceDesc: 'SPD +8% · เจาะเกราะ (DEF Pen) +8%',
    fourPieceDesc: 'เมื่อลด DEF ศัตรูสำเร็จ เพิ่มดาเมจให้พันธมิตรที่โจมตีเป้าหมายนั้น +8% (1 เทิร์น)',
    twoPieceBonus: { spdPct: 8, defPenPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'CycloneJoker Twin Crest', lore: 'หน้ากากสองจิตหนึ่งกายแห่งเมืองแห่งสายลมฟูโตะ' },
      weapon: {
        name: 'Metal Shaft & Trigger Magnum',
        lore: 'เน้นต่อสู้มือเปล่าในร่างหลัก (CycloneJoker) แต่มีอาวุธประจำร่างอื่น เช่น กระบอง เมทัลชาฟต์ (Metal Shaft) และปืน ทริกเกอร์แม็กนั่ม (Trigger Magnum)',
      },
      armor: { name: 'Double Half-Boiled Mantle', lore: 'เกราะครึ่งซีกผสานพลังวายุและโจ๊กเกอร์อย่างลงตัว' },
      relic: { name: 'Joker Extreme Striders', lore: 'รองเท้าแยกสองซีกพุ่งเข้าถล่มด้วย Maximum Drive' },
    },
  },
  {
    id: 'ooo-medajalibur',
    codexNumber: 12,
    tierRarity: 'SSR',
    name: 'TaToBa Core Combo',
    riderSeries: '12. โอส (OOO)',
    weaponSummary: 'Medajalibur',
    iconUrl: relic12Ooo,
    accentColor: 'text-lime-300 border-lime-500/60',
    twoPieceDesc: 'ATK +8% · โอกาสได้ AP โบนัส +10%',
    fourPieceDesc: 'เมื่อใช้ Active Skill สุ่มมอบ ATK +10% หรือ DEF +10% ให้พันธมิตรที่อ่อนแอสุด (1 เทิร์น)',
    twoPieceBonus: { atkPct: 8, bonusApChancePct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Taka Hawk Visor', lore: 'ดวงตาเหยี่ยวสีแดงเฉียบคมมองทะลุจุดอ่อนคอร์เมดัล' },
      weapon: {
        name: 'Medajalibur',
        lore: 'เมดัลจาลิเบอร์ (Medajalibur) ดาบที่ใส่เหรียญ Cell Medal 3 เหรียญเพื่อสแกนและปลดปล่อยท่าไม้ตาย Triple Scanning Charge',
      },
      armor: { name: 'Tora Claw Breastplate', lore: 'เกราะเสือสีเหลืองติดกรงเล็บ Tora Claw อันแหลมคม' },
      relic: { name: 'Batta Hopper Greaves', lore: 'สนับแข้งตั๊กแตนกระโดดสูงปิดฉาก Scanning Charge' },
    },
  },
  {
    id: 'fourze-barizun',
    codexNumber: 13,
    tierRarity: 'SR',
    name: 'Cosmic Astro Switch',
    riderSeries: '13. โฟร์เซ (Fourze)',
    weaponSummary: 'Billy the Rod & Barizun Sword',
    iconUrl: relic13Fourze,
    accentColor: 'text-cyan-300 border-sky-400/60',
    twoPieceDesc: 'DEF +12% · ค่าโล่ (Rider Shield) +12%',
    fourPieceDesc: 'เมื่อมอบโล่ให้เพื่อนร่วมทีม ฟื้นฟู HP ผู้รับโล่ 6% ของค่าโล่ที่สร้าง',
    twoPieceBonus: { defPct: 12, shieldStrengthPct: 12 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Rocket Space Helmet', lore: 'หมวกอวกาศทรงจรวดแห่งชมรม Kamen Rider Club' },
      weapon: {
        name: 'Billy the Rod & Barizun Sword',
        lore: 'บิลลีเดอะร็อด (Billy the Rod) ดาบสายฟ้าจากสวิตช์ Elek และ บาริซุนซอร์ด (Barizun Sword) ดาบอวกาศประจำร่างคอสมิก',
      },
      armor: { name: 'Cosmic States Astro Suit', lore: 'ชุดอวกาศผสานพลังทั้ง 40 Astro Switch เข้าด้วยกัน' },
      relic: { name: 'Rocket Drill Boosters', lore: 'บูสเตอร์จรวดคู่ทะยานสู่อวกาศ Limit Break' },
    },
  },
  {
    id: 'wizard-swordgun',
    codexNumber: 14,
    tierRarity: 'R',
    name: 'Mana Ring Alchemy',
    riderSeries: '14. วิซาร์ด (Wizard)',
    weaponSummary: 'WizarSwordGun',
    iconUrl: relic14Wizard,
    accentColor: 'text-rose-300 border-red-400/60',
    twoPieceDesc: 'Effect RES +15% · เกจพลังงานเมื่อตีพื้นฐาน +5%',
    fourPieceDesc: 'เมื่อล้างสถานะผิดปกติให้ทีม เพิ่มกันสถานะเวท/ดีบัฟทีม +10% (1 เทิร์น)',
    twoPieceBonus: { effectResPct: 15, basicEnergyGainPct: 5 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Flame Gemstone Visor', lore: 'หน้ากากอัญมณีสีแดงเพลิงส่องประกายวงเวทแห่งความหวัง' },
      weapon: {
        name: 'WizarSwordGun',
        lore: 'วิซซอร์ดกัน (WizarSwordGun) อาวุธเวทมนตร์ที่สลับโหมดได้อย่างอิสระระหว่างโหมดดาบ (Sword Mode) และโหมดปืน (Gun Mode)',
      },
      armor: { name: 'Crimson Robe Mantle', lore: 'เสื้อคลุมจอมเวทดูดซับพลังมานาและต้านทานเวทมืด' },
      relic: { name: 'Strike Wizard Sabatons', lore: 'รองเท้าประทับตราแหวน Kick Strike ระเบิดวงเวทเพลิง' },
    },
  },
  {
    id: 'gaim-musou',
    codexNumber: 15,
    tierRarity: 'SR',
    name: 'Helheim Lockseed Arms',
    riderSeries: '15. ไกมุ (Gaim)',
    weaponSummary: 'Musou Saber & Daidaimaru',
    iconUrl: relic15Gaim,
    accentColor: 'text-orange-300 border-orange-500/60',
    twoPieceDesc: 'DEF +15% · ลดดาเมจจาก Boss/Elite +8%',
    fourPieceDesc: 'เมื่อกาง Defensive Ward หรือลดดาเมจให้ทีม เพิ่ม DEF Up +15% (1 เทิร์น)',
    twoPieceBonus: { defPct: 15, bossDmgCutPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Orange Kabuto Helmet', lore: 'หมวกเกราะซามูไรส้มแห่งผู้ปกครองป่า Helheim' },
      weapon: {
        name: 'Musou Saber & Daidaimaru',
        lore: 'มูโซว เซเบอร์ (Musou Saber) ดาบซามูไรคู่ใจที่ติดปืนพก และ ไดไดมารุ (Daidaimaru) ดาบส้มประจำร่าง Orange Arms ที่ต่อด้ามรวมเป็นง้าวได้',
      },
      armor: { name: 'Orange Arms Sengoku Plate', lore: 'เกราะขุนศึกยุคเซ็นโกคุผลักดันพลัง Lockseed เต็มกำลัง' },
      relic: { name: 'Burai Squash Greaves', lore: 'สนับแข้งซามูไรฟาดฟันท่า Orange Squash' },
    },
  },

  // ================= ROW 4 (16..20): Drive, Ghost, Ex-Aid, Build, Zi-O =================
  {
    id: 'drive-handle',
    codexNumber: 16,
    tierRarity: 'SSR',
    name: 'Top Gear Shift Car',
    riderSeries: '16. ไดรฟ์ (Drive)',
    weaponSummary: 'Handle-Ken & Door-Ju',
    iconUrl: relic16Drive,
    accentColor: 'text-red-300 border-red-500/60',
    twoPieceDesc: 'SPD +10% · ดาเมจตามส่วนต่างความเร็ว +10%',
    fourPieceDesc: 'เมื่อเริ่มการต่อสู้ ลด SPD ศัตรูที่ SPD สูงสุด 10% (1 เทิร์น)',
    twoPieceBonus: { spdPct: 10, spdDiffDmgPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Tridoron Aero Visor', lore: 'หมวกเกราะรถแข่งความเร็วสูงพร้อมไฟหน้าสแกน Roidmude' },
      weapon: {
        name: 'Handle-Ken & Door-Ju',
        lore: 'แฮนเดิลเคน (Handle-Ken) ดาบรูปพวงมาลัยรถยนต์สำหรับหมุนดริฟต์ฟัน และ ดอร์จู (Door-Ju) ปืนรูปประตูรถที่ต้องเปิด-ปิดเพื่อรีโหลดกระสุน',
      },
      armor: { name: 'Type Speed Tire Suit', lore: 'เกราะยางสปอร์ตสลับเปลี่ยน Shift Car กลางสนามรบ' },
      relic: { name: 'Full Throttle Drift Boots', lore: 'รองเท้าเร่งเทอร์โบปิดฉากด้วยท่า Speedrop' },
    },
  },
  {
    id: 'ghost-gangun',
    codexNumber: 17,
    tierRarity: 'R',
    name: 'Eyecon Soul Resonance',
    riderSeries: '17. โกสต์ (Ghost)',
    weaponSummary: 'Gan Gun Saber',
    iconUrl: relic17Ghost,
    accentColor: 'text-orange-200 border-amber-400/60',
    twoPieceDesc: 'MAX HP +12% · Regen / HoT +10%',
    fourPieceDesc: 'เมื่อ HP ลดต่ำกว่า 30% ครั้งแรกในฉาก ได้รับโล่ 15% MAX HP (1 เทิร์น)',
    twoPieceBonus: { hpPct: 12, regenEffPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Ore Soul Horn Visor', lore: 'หน้ากากวิญญาณเรืองแสงเชื่อมโยงพลัง 15 วีรชน Eyecon' },
      weapon: {
        name: 'Gan Gun Saber',
        lore: 'กันกันเซเบอร์ (Gan Gun Saber) อาวุธหลักที่ถอดประกอบเปลี่ยนรูปแบบได้หลากหลาย ทั้งโหมดดาบ โหมดปืน และโหมดมีดคู่',
      },
      armor: { name: 'Transient Soul Parka', lore: 'เสื้อฮู้ดวิญญาณล่องหนหลบหลีกการโจมตีและฟื้นพลังใจ' },
      relic: { name: 'Omega Drive Float Greaves', lore: 'เกราะขาลอยตัวปล่อยท่าไม้ตาย Omega Drive' },
    },
  },
  {
    id: 'exaid-gashacon',
    codexNumber: 18,
    tierRarity: 'R',
    name: 'Mighty Critical Level 99',
    riderSeries: '18. เอ็กเซด (Ex-Aid)',
    weaponSummary: 'Gashacon Breaker',
    iconUrl: relic18Exaid,
    accentColor: 'text-pink-300 border-pink-500/60',
    twoPieceDesc: 'ค่าฟื้นฟู HP +12% · CRIT Rate +8%',
    fourPieceDesc: 'เมื่อฟื้นฟู HP ให้ทีม เพิ่ม CRIT DMG ให้พันธมิตรที่ HP สูงสุด +12% (1 เทิร์น)',
    twoPieceBonus: { healEffPct: 12, critRatePct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Gamer Action Goggles', lore: 'แว่นตาเกมเมอร์อัจฉริยะวิเคราะห์ Hitbox และโอกาส Critical' },
      weapon: {
        name: 'Gashacon Breaker',
        lore: 'กาชาคอนเบรกเกอร์ (Gashacon Breaker) อาวุธเกมสุดแกร่งที่กดปุ่ม A/B สลับระหว่างโหมดค้อนยักษ์และโหมดดาบได้ทันที',
      },
      armor: { name: 'Hyper Muteki Pixel Chest', lore: 'เกราะพิกเซลสว่างไสวที่ป้องกัน Bugster Virus' },
      relic: { name: 'Critical Strike Pixel Boots', lore: 'รองเท้ากระโดดเหยียบสะสมคอมโบ Mighty Critical Strike' },
    },
  },
  {
    id: 'build-pandora',
    codexNumber: 19,
    tierRarity: 'R',
    name: 'Best Match Formula',
    riderSeries: '19. บิลด์ (Build)',
    weaponSummary: 'Drill Crusher',
    iconUrl: relic19Build,
    accentColor: 'text-cyan-300 border-cyan-500/60',
    twoPieceDesc: 'DEF +12% · ATK +8%',
    fourPieceDesc: 'เมื่อเพิ่ม ATK Up หรือ DEF Up ให้ทีม ฟื้นเกจพลังงานผู้สวมใส่ +6% (1 ครั้ง/เทิร์น)',
    twoPieceBonus: { defPct: 12, atkPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'RabbitTank Twin Lens', lore: 'เลนส์คู่สมการฟิสิกส์วิเคราะห์จุดอ่อนศัตรู' },
      weapon: {
        name: 'Drill Crusher',
        lore: 'ดริลครัชเชอร์ (Drill Crusher) อาวุธสารพัดประโยชน์ที่ใส่ Fullbottle และเปลี่ยนโหมดระหว่างดาบสว่านหมุนความเร็วสูงกับปืนเลเซอร์ได้',
      },
      armor: { name: 'Pandora Half-Split Plate', lore: 'เกราะสองขั้วประสานพลังความเร็วและพลังป้องกัน' },
      relic: { name: 'Vortex Hopper Striders', lore: 'เกราะขาสปริงคำนวณวิถีกราฟ Vortex Finish' },
    },
  },
  {
    id: 'zio-chronicle',
    codexNumber: 20,
    tierRarity: 'UR',
    name: 'Ohma Ridewatch Sovereign',
    riderSeries: '20. จีโอ (Zi-O)',
    weaponSummary: 'Zikan Girade',
    iconUrl: relic20Zio,
    accentColor: 'text-amber-300 border-amber-500/60',
    twoPieceDesc: 'SPD +8% · ประสิทธิภาพฟื้นฟูพลังงาน +10%',
    fourPieceDesc: 'Active ช่วยเหลือ/ล้างสถานะทีม มอบ Speed Up +10% (1 เทิร์น, CD 2 เทิร์น)',
    twoPieceBonus: { spdPct: 8, energyRegenEffPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Katakana Chronos Crown', lore: 'มงกุฎกาลเวลาแห่งราชาไรเดอร์ผู้ครองทุกยุค' },
      weapon: {
        name: 'Zikan Girade',
        lore: 'ซิกันเกรด (Zikan Girade) อาวุธเข็มนาฬิกาประจำตัวจีโอที่หมุนหน้าปัดเปลี่ยนเป็นโหมดดาบ (Ken) และโหมดปืน (Ju) พร้อมใส่ Ridewatch ได้',
      },
      armor: { name: 'Ohma Gold Mantle', lore: 'เกราะราชันย์ทองคำสะท้อนการรุกของศัตรู' },
      relic: { name: 'Time Break Sabatons', lore: 'รองเท้าเหยียบห้วงมิติปิดฉากด้วย King Time Break' },
    },
  },

  // ================= EXTRA SIGNATURE RIDER SETS (Reiwa / Limited / Myth / Secret) =================
  {
    id: 'hypermuteki-golden',
    tierRarity: 'SECRET',
    name: 'Golden Invincibility',
    riderSeries: 'Hyper Muteki (Heisei Limited)',
    weaponSummary: 'Hyper Critical Sparking',
    accentColor: 'text-yellow-200 border-yellow-400/70',
    twoPieceDesc: 'ATK +12% · เกจพลังงานเมื่อตีพื้นฐาน +5%',
    fourPieceDesc: 'เมื่อใช้ Active Skill มอบ Rider Shield (12% MAX HP, 1 เทิร์น)',
    twoPieceBonus: { atkPct: 12, basicEnergyGainPct: 5 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Muteki Golden Crown', lore: 'มงกุฎทองคำเปล่งประกายระดับสูงสุดที่ไร้ขีดจำกัด' },
      weapon: { name: 'Sparking Golden Gauntlets', lore: 'ถุงมือแสงทองเร่งพลังโจมตีไร้เทียมทาน' },
      armor: { name: 'No Continues Golden Plate', lore: 'เกราะพิกเซลทองคำสร้างโล่พลังงานคุ้มกันผู้สวมใส่' },
      relic: { name: 'Hyper Critical Greaves', lore: 'รองเท้าพุ่งทะลุกรอบเวลาปิดฉากศัตรู' },
    },
  },
  {
    id: 'mao-crystal',
    tierRarity: 'UR',
    name: 'Crystal Resonance Barrier',
    riderSeries: 'Mao (Cristal)',
    weaponSummary: 'Crystal Prism Core',
    accentColor: 'text-cyan-200 border-cyan-400/60',
    twoPieceDesc: 'MAX HP +12% · ความแกร่งโล่ +15%',
    fourPieceDesc: 'เมื่อโล่ถูกโจมตีหรือแตก ยิงดาเมจคริสตัล 80% ATK สวนกลับ (1 ครั้ง/เทิร์น)',
    twoPieceBonus: { hpPct: 12, shieldStrengthPct: 15 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Cristal Prism Visor', lore: 'หน้ากากคริสตัลหักเหแสงป้องกันการโจมตี' },
      weapon: { name: 'Prism Shatter Bracers', lore: 'ปลอกแขนผลึกสะท้อนแรงกระแทกเป็นดาเมจเวท' },
      armor: { name: 'Aegis Quartz Mantle', lore: 'เกราะคริสตัลเสริมความแกร่งของบาเรีย' },
      relic: { name: 'Glass Horizon Boots', lore: 'รองเท้าผลึกแก้วเคลื่อนที่ไร้เสียง' },
    },
  },
  {
    id: 'zeroone-rising',
    tierRarity: 'UR',
    name: 'Rising Impact Overdrive',
    riderSeries: 'Kamen Rider Zero-One',
    weaponSummary: 'Attache Calibur',
    accentColor: 'text-lime-200 border-lime-400/60',
    twoPieceDesc: 'SPD +10% · ดาเมจสกิลหลายฮิต/เร่งเทิร์น +10%',
    fourPieceDesc: 'ทุกครั้งที่ทีมใช้ Active Skill ครบ 3 ครั้ง ผู้สวมใส่ได้ Speed Up +15% (1 เทิร์น)',
    twoPieceBonus: { spdPct: 10, multiHitDmgPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Hopper Sensor Helm', lore: 'หมวก AI คำนวณวิถีคอมโบความเร็วสูง' },
      weapon: { name: 'Attache Calibur Grips', lore: 'ปลอกแขนควงดาบตัดผ่านความเร็วเสียง' },
      armor: { name: 'Hiden Rising Suit', lore: 'ชุดไฮเทคนีออนไลม์เร่งจังหวะทีม' },
      relic: { name: 'Rising Impact Greaves', lore: 'สนับแข้งกระโดดแรงส่งสูงปลดปล่อย Rising Impact' },
    },
  },
  {
    id: 'geats-desire',
    tierRarity: 'UR',
    name: 'Desire Mark IX',
    riderSeries: 'Kamen Rider Geats',
    weaponSummary: 'Geats Buster QB9',
    accentColor: 'text-orange-200 border-orange-400/60',
    twoPieceDesc: 'CRIT Rate +12% · ATK +8%',
    fourPieceDesc: 'เมื่อติดคริติคอลใส่ศัตรูที่ไม่มีบัฟ สร้างดาเมจโบนัส 20% ATK (1 ครั้ง/เทิร์น)',
    twoPieceBonus: { critRatePct: 12, atkPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Nine-Tail Fox Visor', lore: 'หน้ากากจิ้งจอกเก้าหางผู้เขียนกฎ Desire Grand Prix' },
      weapon: { name: 'Magnum Boost Mk.IX Brace', lore: 'ปลอกแขนยิงกระสุนแสงผสานเพลิงทมิฬ' },
      armor: { name: 'Genesis White Mantle', lore: 'เสื้อคลุมขาวบริสุทธิ์แห่งผู้สร้างโลกใหม่' },
      relic: { name: 'Boost IX Tail Greaves', lore: 'ไอพ่นบูสต์เก้าหางเร่งจังหวะโจมตีต่อเนื่อง' },
    },
  },
  {
    id: 'myth-chronicle',
    tierRarity: 'UR',
    name: 'Mythic Chronicle Hymn',
    riderSeries: 'My-th',
    weaponSummary: 'Chronicle Grimoire',
    accentColor: 'text-amber-200 border-amber-300/60',
    twoPieceDesc: 'ค่าฟื้นฟู HP +15% · MAX HP +8%',
    fourPieceDesc: 'เมื่อฟื้นฟู HP ให้พันธมิตรที่ HP <50% มอบ DEF Up +15% (1 เทิร์น, 1 ครั้ง/เทิร์น)',
    twoPieceBonus: { healEffPct: 15, hpPct: 8 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Legend Feather Crown', lore: 'มงกุฎตำนานคุ้มครองผู้รอดชีวิตในสนามรบ' },
      weapon: { name: 'Chronicle Weaver Gloves', lore: 'ถุงมือทอแสงฟื้นคืนพลังชีวิตให้พันธมิตร' },
      armor: { name: 'Mythic Sanctuary Robe', lore: 'เสื้อคลุมตำนานเสริมความทนทานให้ทีม' },
      relic: { name: 'Finale Stride Boots', lore: 'รองเท้าก้าวสู่บทสรุปแห่งชัยชนะ' },
    },
  },
  {
    id: 'zeztz-dream',
    tierRarity: 'SSR',
    name: 'Lucid Guard Matrix',
    riderSeries: 'Zeztz',
    weaponSummary: 'Dream Matrix Shield',
    accentColor: 'text-indigo-200 border-indigo-400/60',
    twoPieceDesc: 'Effect RES +15% · เกจพลังงานเมื่อตีพื้นฐาน +5%',
    fourPieceDesc: 'เมื่อกางโล่หรือป้องกันดาเมจสำเร็จ ลด ATK ผู้โจมตี 10% (1 เทิร์น, 1 ครั้ง/เทิร์น)',
    twoPieceBonus: { effectResPct: 15, basicEnergyGainPct: 5 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Lucid Visor MK-Z', lore: 'หน้ากากวิเคราะห์คลื่นจิตป้องกันสถานะผิดปกติ' },
      weapon: { name: 'Pulse Guard Gauntlets', lore: 'ปลอกแขนเบี่ยงแรงโจมตีและลดพลังศัตรู' },
      armor: { name: 'Matrix Weave Armor', lore: 'เกราะกันสถานะและดูดซับแรงกระแทก' },
      relic: { name: 'Astral Step Boots', lore: 'รองเท้าเคลื่อนที่ในห้วงฝันอย่างมั่นคง' },
    },
  },
  {
    id: 'rid-breaker',
    tierRarity: 'SSR',
    name: 'Nullify Breaker Protocol',
    riderSeries: 'RID',
    weaponSummary: 'Dispel Blade',
    accentColor: 'text-sky-200 border-sky-400/60',
    twoPieceDesc: 'เจาะเกราะ (DEF Pen) +10% · Effect RES +10%',
    fourPieceDesc: 'เมื่อลบบัฟศัตรูสำเร็จ เพิ่มดาเมจผู้สวมใส่ +12% (1 เทิร์น)',
    twoPieceBonus: { defPenPct: 10, effectResPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Breaker Scan Visor', lore: 'หน้ากากจับจุดอ่อนบัฟและเกราะศัตรู' },
      weapon: { name: 'Nullify Edge Bracers', lore: 'ปลอกแขนตัดสลายพลังบัฟของศัตรู' },
      armor: { name: 'RID Tactical Plate', lore: 'เกราะยุทธวิธีต้านทานสถานะผิดปกติ' },
      relic: { name: 'Pierce Dash Greaves', lore: 'รองเท้าพุ่งเจาะเกราะตรงเข้าสู่จุดตาย' },
    },
  },
  {
    id: 'saber-rekka',
    tierRarity: 'SSR',
    name: 'Flame Swordsman Rekka',
    riderSeries: 'Kamen Rider Saber',
    weaponSummary: 'Kaenken Rekka',
    iconUrl: undefined,
    accentColor: 'text-orange-200 border-red-400/60',
    twoPieceDesc: 'ATK +10% · ดาเมจสถานะ Burn +15%',
    fourPieceDesc: 'เมื่อโจมตีศัตรูที่ติด Burn ยืดระยะเวลา Burn +1 เทิร์น (สูงสุด 3T, 1 ครั้ง/ฉาก)',
    twoPieceBonus: { atkPct: 10, burnDmgPct: 15 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Brave Dragon Horn', lore: 'หมวกเกราะมังกรเพลิงแห่งนักดาบอัคคี' },
      weapon: { name: 'Kaenken Rekka Grips', lore: 'ถุงมือจับดาบเพลิงจุดเปลวไฟต่อเนื่อง' },
      armor: { name: 'Wonder Story Plate', lore: 'เกราะแห่งบทเพลงเปลวไฟเพิ่มพลังโจมตี' },
      relic: { name: 'Xross Ember Boots', lore: 'รองเท้าเพลิงลุกโชนแผดเผาศัตรู' },
    },
  },
  {
    id: 'revi-vistamp',
    tierRarity: 'SSR',
    name: 'Buddy Remix Vistamp',
    riderSeries: 'Kamen Rider Revi',
    weaponSummary: 'Ohinbuster 50',
    accentColor: 'text-pink-200 border-cyan-400/60',
    twoPieceDesc: 'ATK +10% · ดาเมจโจมตีซ้ำ/ประสาน +12%',
    fourPieceDesc: 'โจมตีเดี่ยวสร้างดาเมจเพิ่ม 15% ATK หากพันธมิตรเพิ่งโจมตีเป้าเดียวกัน',
    twoPieceBonus: { atkPct: 10, followUpDmgPct: 12 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Rex Stamp Visor', lore: 'หน้ากากไดโนเสาร์ประสานจังหวะคู่หู' },
      weapon: { name: 'Remix Sync Gauntlets', lore: 'ปลอกแขนประสานคอมโบกับพันธมิตร' },
      armor: { name: 'Vistamp Twin Suit', lore: 'ชุดนีออนชมพู-ฟ้าเสริมพลังโจมตีคู่' },
      relic: { name: 'Stamping Finish Boots', lore: 'รองเท้าปิดฉากคอมโบคู่หู' },
    },
  },
  {
    id: 'gavv-gochizo',
    tierRarity: 'SSR',
    name: 'Popping Sweet Shield',
    riderSeries: 'Kamen Rider Gavv',
    weaponSummary: 'Gavvgablade',
    accentColor: 'text-purple-200 border-pink-400/60',
    twoPieceDesc: 'MAX HP +10% · ค่าโล่ที่สร้างได้ +12%',
    fourPieceDesc: 'เมื่อได้รับโล่ใหม่ จะได้รับ DEF Up +12% (1 เทิร์น)',
    twoPieceBonus: { hpPct: 10, shieldStrengthPct: 12 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Gummy Pop Visor', lore: 'หน้ากากเจลลี่ดูดซับแรงกระแทกอย่างยืดหยุ่น' },
      weapon: { name: 'Gochizo Assist Gloves', lore: 'ถุงมือเสริมพลังโล่ป้องกันทีม' },
      armor: { name: 'Overload Candy Plate', lore: 'เกราะพลังหวานแกร่งขึ้นเมื่อมีโล่' },
      relic: { name: 'Sweet Bounce Boots', lore: 'รองเท้ายืดหยุ่นรับแรงกระแทก' },
    },
  },
  {
    id: 'gotchard-alchemy',
    tierRarity: 'SR',
    name: 'Alchemy Chemy Restore',
    riderSeries: 'Kamen Rider Gotchard',
    weaponSummary: 'Gotcharge Gun',
    accentColor: 'text-cyan-200 border-sky-400/60',
    twoPieceDesc: 'ค่าฟื้นฟู HP +12% · Effect RES +10%',
    fourPieceDesc: 'เมื่อล้างดีบัฟพันธมิตรสำเร็จ มอบ Nano-Repair ฟื้นฟู HP 5% MAX HP (1 เทิร์น)',
    twoPieceBonus: { healEffPct: 12, effectResPct: 10 },
    fourPieceBonus: {},
    pieces: {
      helm: { name: 'Steamhopper Goggles', lore: 'แว่นเล่นแร่แปรธาตุวิเคราะห์สารพิษและดีบัฟ' },
      weapon: { name: 'Alchemy Synth Bracers', lore: 'ปลอกแขนสังเคราะห์เคมีฟื้นฟูสภาพ' },
      armor: { name: 'Chemy Cobalt Suit', lore: 'เกราะแร่ธาตุต้านทานสถานะผิดปกติ' },
      relic: { name: 'Hopper Fever Greaves', lore: 'รองเท้าเร่งปฏิกิริยาเยียวยาทีม' },
    },
  },
  {
    id: 'evolto-blackhole',
    tierRarity: 'SECRET',
    name: 'Evolto Black Hole Singularity',
    riderSeries: 'Evolto [Raid Secret]',
    weaponSummary: 'Evol Trigger Black Hole',
    accentColor: 'text-fuchsia-200 border-fuchsia-400',
    isSecret: true,
    twoPieceDesc: 'ATK +18% · HP +15%',
    fourPieceDesc: 'ATK +20% · CRIT Rate +15% · CRIT DMG +25% · Start Energy +15',
    twoPieceBonus: { atkPct: 18, hpPct: 15 },
    fourPieceBonus: { atkPct: 20, critRatePct: 15, critDmgPct: 25, startEnergy: 15 },
    pieces: {
      helm: { name: 'Black Hole Evol Visor [SECRET]', lore: 'ดวงตาหลุมดำของ Evolto ที่กลืนกินทุกสรรพสิ่ง' },
      weapon: { name: 'Evol Trigger Black Gauntlet [SECRET]', lore: 'ปลอกแขนเร่งพลังเฟสสมบูรณ์เกินขีดจำกัด Hazard Level' },
      armor: { name: 'Pandora Singularity Coat [SECRET]', lore: 'เกราะมิติมืดจากกล่องแพนโดร่าที่ไร้เทียมทาน' },
      relic: { name: 'Event Horizon Greaves [SECRET]', lore: 'เกราะขา Black Hole Finish แรงโน้มถ่วงบดขยี้ดวงดาว' },
    },
  },
];

export const RELIC_SET_MAP: Record<RelicSetId, RelicSetDefinition> = Object.fromEntries(
  RELIC_SETS.map((s) => [s.id, s])
) as Record<RelicSetId, RelicSetDefinition>;

export const OBTAINABLE_RELIC_SETS = RELIC_SETS.filter((s) => !s.isSecret && !isRelicSetLocked(s.id));

const RARITY_MULT: Record<Rarity, number> = {
  R: 0.65,
  SR: 1.0,
  SSR: 1.45,
  UR: 2.0,
  SECRET: 2.75,
};

const MAIN_STAT_BASE: Record<RelicStatKey, { base: number; perLevel: number }> = {
  HP: { base: 140, perLevel: 38 },
  ATK: { base: 24, perLevel: 8 },
  DEF: { base: 18, perLevel: 6 },
  SPD: { base: 5, perLevel: 1.4 },
  HP_PCT: { base: 6, perLevel: 1.8 },
  ATK_PCT: { base: 6, perLevel: 1.8 },
  DEF_PCT: { base: 7, perLevel: 2.1 },
  CRIT_RATE: { base: 5, perLevel: 1.4 },
  CRIT_DMG: { base: 9, perLevel: 2.5 },
};

const SUB_STAT_STEP: Record<RelicStatKey, { min: number; max: number }> = {
  HP: { min: 45, max: 95 },
  ATK: { min: 8, max: 18 },
  DEF: { min: 7, max: 15 },
  SPD: { min: 2, max: 4 },
  HP_PCT: { min: 3, max: 6 },
  ATK_PCT: { min: 3, max: 6 },
  DEF_PCT: { min: 3, max: 7 },
  CRIT_RATE: { min: 2, max: 5 },
  CRIT_DMG: { min: 4, max: 9 },
};

const ALL_SUB_KEYS: RelicStatKey[] = [
  'ATK',
  'HP',
  'DEF',
  'SPD',
  'ATK_PCT',
  'HP_PCT',
  'DEF_PCT',
  'CRIT_RATE',
  'CRIT_DMG',
];

export function computeMainStatValue(key: RelicStatKey, rarity: Rarity, level: number): number {
  const spec = MAIN_STAT_BASE[key];
  const rMult = RARITY_MULT[rarity] || 1;
  return Math.max(1, Math.round((spec.base + spec.perLevel * Math.max(0, Math.min(15, level))) * rMult));
}

function rollSubStatValue(key: RelicStatKey, rarity: Rarity): number {
  const range = SUB_STAT_STEP[key];
  const rMult = Math.max(0.75, (RARITY_MULT[rarity] || 1) * 0.8);
  const raw = range.min + Math.random() * (range.max - range.min);
  return Math.max(1, Math.round(raw * rMult));
}

export function getRelicMainStatPool(slot: EquipSlot): RelicStatKey[] {
  if (slot === 'helm') return ['HP'];
  if (slot === 'weapon') return ['ATK'];
  if (slot === 'armor') return ['ATK_PCT', 'HP_PCT', 'DEF_PCT', 'CRIT_RATE', 'CRIT_DMG'];
  return ['SPD', 'ATK_PCT', 'HP_PCT', 'DEF_PCT'];
}

function pickMainStatKey(slot: EquipSlot): RelicStatKey {
  const pool = getRelicMainStatPool(slot);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function syncCachedFlatBonuses(
  mainStat: RelicStatRoll,
  subStats: RelicStatRoll[],
  rarity: Rarity,
  level: number
): { atkBonus: number; hpBonus: number; defBonus: number; spdBonus: number } {
  let atkBonus = 0;
  let hpBonus = 0;
  let defBonus = 0;
  let spdBonus = 0;

  const applyRoll = (roll: RelicStatRoll) => {
    if (roll.key === 'ATK') atkBonus += roll.value;
    else if (roll.key === 'HP') hpBonus += roll.value;
    else if (roll.key === 'DEF') defBonus += roll.value;
    else if (roll.key === 'SPD') spdBonus += roll.value;
    else if (roll.key === 'ATK_PCT') atkBonus += Math.round(roll.value * 4.5);
    else if (roll.key === 'HP_PCT') hpBonus += Math.round(roll.value * 24);
    else if (roll.key === 'DEF_PCT') defBonus += Math.round(roll.value * 2.8);
    else if (roll.key === 'CRIT_RATE') atkBonus += Math.round(roll.value * 3);
    else if (roll.key === 'CRIT_DMG') atkBonus += Math.round(roll.value * 1.8);
  };

  applyRoll(mainStat);
  subStats.forEach(applyRoll);

  const minFloor = Math.round((RARITY_MULT[rarity] || 1) * (10 + level * 2));
  if (atkBonus === 0 && hpBonus === 0 && defBonus === 0 && spdBonus === 0) {
    atkBonus = minFloor;
  }
  return { atkBonus, hpBonus, defBonus, spdBonus };
}

export function generateRelic(opts: {
  rarity: Rarity;
  setId?: RelicSetId;
  slot?: EquipSlot;
  level?: number;
  mainStatKey?: RelicStatKey;
  forceSecret?: boolean;
}): EquipmentItem {
  const isSecret = Boolean(opts.forceSecret || opts.rarity === 'SECRET' || opts.setId === 'evolto-blackhole');
  const rarity: Rarity = isSecret ? 'SECRET' : opts.rarity;
  const setDef =
    isSecret
      ? RELIC_SET_MAP['evolto-blackhole']
      : opts.setId && !isRelicSetLocked(opts.setId)
        ? RELIC_SET_MAP[opts.setId] || OBTAINABLE_RELIC_SETS[0]
        : OBTAINABLE_RELIC_SETS[Math.floor(Math.random() * OBTAINABLE_RELIC_SETS.length)];

  const slots: EquipSlot[] = ['helm', 'weapon', 'armor', 'relic'];
  const slot = opts.slot || slots[Math.floor(Math.random() * slots.length)];
  const level = Math.max(0, Math.min(15, opts.level ?? 0));
  const validMains = getRelicMainStatPool(slot);
  const mainKey =
    opts.mainStatKey && validMains.includes(opts.mainStatKey) ? opts.mainStatKey : pickMainStatKey(slot);
  const mainStat: RelicStatRoll = {
    key: mainKey,
    value: computeMainStatValue(mainKey, rarity, level),
  };

  const desiredSubs = rarity === 'R' ? 2 : rarity === 'SR' ? 3 : 4;
  const availableKeys = ALL_SUB_KEYS.filter((k) => k !== mainKey).sort(() => Math.random() - 0.5);
  const subStats: RelicStatRoll[] = availableKeys.slice(0, desiredSubs).map((k) => ({
    key: k,
    value: rollSubStatValue(k, rarity),
    rollCount: 1,
  }));

  const piece = setDef.pieces[slot];
  const cached = syncCachedFlatBonuses(mainStat, subStats, rarity, level);

  return {
    uid: `relic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    templateId: `relic-${setDef.id}-${slot}-${rarity}`,
    name: piece.name,
    slot,
    rarity,
    setId: setDef.id,
    level,
    mainStat,
    subStats,
    isSecret,
    isLocked: false,
    isTrash: false,
    ...cached,
    equippedToCharId: null,
  };
}

export function synthesizeRelic(opts: {
  setId: RelicSetId;
  slot: EquipSlot;
  rarity: 'SSR' | 'UR';
  mainStatKey?: RelicStatKey;
}): EquipmentItem {
  return generateRelic({
    rarity: opts.rarity,
    setId: opts.setId,
    slot: opts.slot,
    level: 0,
    mainStatKey: opts.mainStatKey,
  });
}

export function rollSecretRaidRelic(): EquipmentItem | null {
  if (Math.random() < SECRET_RAID_DROP_RATE) {
    return generateRelic({ rarity: 'SECRET', setId: 'evolto-blackhole', forceSecret: true });
  }
  return null;
}

export function getRelicUpgradeCost(item: EquipmentItem): { gold: number; alloy: number; maxed: boolean } {
  const level = item.level ?? 0;
  if (level >= 15) return { gold: 0, alloy: 0, maxed: true };
  const rMult = item.rarity === 'SECRET' ? 2.2 : item.rarity === 'UR' ? 1.8 : item.rarity === 'SSR' ? 1.4 : item.rarity === 'SR' ? 1.1 : 0.8;
  return {
    gold: Math.round((120 + level * 85) * rMult),
    alloy: Math.max(1, Math.round((1 + Math.floor(level / 3)) * (item.rarity === 'SECRET' || item.rarity === 'UR' ? 1.5 : 1))),
    maxed: false,
  };
}

export function getRelicNextMilestoneLevel(level: number): number {
  const clamped = Math.max(0, Math.min(15, level));
  if (clamped >= 15) return 15;
  return Math.min(15, Math.floor(clamped / 3) * 3 + 3);
}

export function getRelicMultiUpgradeCost(
  item: EquipmentItem,
  targetLevel: number
): { gold: number; alloy: number; steps: number; targetLevel: number; maxed: boolean } {
  const cur = Math.max(0, Math.min(15, item.level ?? 0));
  const clampedTarget = Math.max(cur, Math.min(15, targetLevel));
  if (cur >= 15 || clampedTarget <= cur) {
    return { gold: 0, alloy: 0, steps: 0, targetLevel: cur, maxed: cur >= 15 };
  }
  let gold = 0;
  let alloy = 0;
  for (let lv = cur; lv < clampedTarget; lv++) {
    const stepCost = getRelicUpgradeCost({ ...item, level: lv });
    gold += stepCost.gold;
    alloy += stepCost.alloy;
  }
  return { gold, alloy, steps: clampedTarget - cur, targetLevel: clampedTarget, maxed: false };
}

export function getRelicSalvageRewards(item: EquipmentItem): { gold: number; alloy: number; relicRemains: number } {
  const level = item.level ?? 0;
  const baseGold =
    item.rarity === 'SECRET'
      ? 1200
      : item.rarity === 'UR'
        ? 500
        : item.rarity === 'SSR'
          ? 300
          : item.rarity === 'SR'
            ? 160
            : 80;
  const baseAlloy =
    item.rarity === 'SECRET'
      ? 12
      : item.rarity === 'UR'
        ? 6
        : item.rarity === 'SSR'
          ? 4
          : item.rarity === 'SR'
            ? 2
            : 1;
  const baseRemains =
    item.rarity === 'SECRET'
      ? 200
      : item.rarity === 'UR'
        ? 100
        : item.rarity === 'SSR'
          ? 50
          : item.rarity === 'SR'
            ? 25
            : 10;
  return {
    gold: baseGold + level * 60,
    alloy: baseAlloy + Math.floor(level / 3),
    relicRemains: baseRemains + level * 5,
  };
}

export function upgradeRelicItem(item: EquipmentItem): EquipmentItem {
  const curLevel = item.level ?? 0;
  if (curLevel >= 15) return item;
  const nextLevel = curLevel + 1;
  const normalized = normalizeRelicItem(item);
  const mainStat: RelicStatRoll = {
    key: normalized.mainStat!.key,
    value: computeMainStatValue(normalized.mainStat!.key, normalized.rarity, nextLevel),
  };

  let subStats = (normalized.subStats || []).map((s) => ({ ...s, rollCount: s.rollCount ?? 1 }));
  if (nextLevel % 3 === 0) {
    if (subStats.length < 4) {
      const used = new Set([mainStat.key, ...subStats.map((s) => s.key)]);
      const candidates = ALL_SUB_KEYS.filter((k) => !used.has(k));
      if (candidates.length > 0) {
        const picked = candidates[Math.floor(Math.random() * candidates.length)];
        subStats.push({ key: picked, value: rollSubStatValue(picked, normalized.rarity), rollCount: 1 });
      }
    } else if (subStats.length > 0) {
      const idx = Math.floor(Math.random() * subStats.length);
      subStats[idx] = {
        key: subStats[idx].key,
        value: subStats[idx].value + rollSubStatValue(subStats[idx].key, normalized.rarity),
        rollCount: (subStats[idx].rollCount ?? 1) + 1,
      };
    }
  }

  const cached = syncCachedFlatBonuses(mainStat, subStats, normalized.rarity, nextLevel);
  return {
    ...normalized,
    level: nextLevel,
    mainStat,
    subStats,
    ...cached,
  };
}

export function upgradeRelicToLevel(item: EquipmentItem, targetLevel: number): EquipmentItem {
  let cur = normalizeRelicItem(item);
  const goal = Math.max(cur.level ?? 0, Math.min(15, targetLevel));
  while ((cur.level ?? 0) < goal) {
    cur = upgradeRelicItem(cur);
  }
  return cur;
}

const LEGACY_WEAPON_NAME_MAP: Record<string, string> = {
  'Mighty Flame Gauntlet': 'Titan Sword & Dragon Rod',
  'Zecter Cast-Off Brace': 'Kabuto Kunai Gun',
  'Faiz Shot Power Knuckle': 'Faiz Edge & Faiz Phone',
  'Fullbottle Hazard Grip': 'Drill Crusher',
  'Zikan Sovereign Gauntlets': 'Zikan Girade',
};

export function normalizeRelicItem(item: EquipmentItem): EquipmentItem {
  const upgradedName = LEGACY_WEAPON_NAME_MAP[item.name] || item.name;
  if (item.setId && item.mainStat && Array.isArray(item.subStats) && item.level !== undefined) {
    return upgradedName === item.name ? item : { ...item, name: upgradedName };
  }

  const fallbackSetId: RelicSetId =
    item.rarity === 'SECRET'
      ? 'evolto-blackhole'
      : item.templateId.includes('w-4') || item.templateId.includes('r-3')
        ? 'zio-chronicle'
        : item.templateId.includes('w-3') || item.templateId.includes('h-2')
          ? 'kuuga-arcle'
          : item.templateId.includes('a-3')
            ? 'faiz-smartbrain'
            : item.templateId.includes('r-2')
              ? 'kabuto-zecter'
              : 'build-pandora';

  const level = item.level ?? 0;
  const mainKey: RelicStatKey =
    item.mainStat?.key ||
    (item.slot === 'helm'
      ? 'HP'
      : item.slot === 'weapon'
        ? 'ATK'
        : item.slot === 'armor'
          ? 'HP_PCT'
          : 'SPD');

  const mainStat: RelicStatRoll = item.mainStat || {
    key: mainKey,
    value: computeMainStatValue(mainKey, item.rarity, level),
  };

  const defaultSubs: RelicStatRoll[] =
    item.subStats && item.subStats.length > 0
      ? item.subStats.map((s) => ({ ...s, rollCount: s.rollCount ?? 1 }))
      : [
          { key: mainKey === 'ATK' ? 'CRIT_RATE' : 'ATK', value: Math.max(4, item.atkBonus || 12), rollCount: 1 },
          { key: mainKey === 'HP' ? 'DEF' : 'HP', value: Math.max(40, item.hpBonus || 90), rollCount: 1 },
          ...(item.rarity !== 'R'
            ? [{ key: 'SPD' as RelicStatKey, value: Math.max(2, Math.round(item.spdBonus / 3) || 3), rollCount: 1 }]
            : []),
          ...(item.rarity === 'SSR' || item.rarity === 'UR' || item.rarity === 'SECRET'
            ? [{ key: 'CRIT_DMG' as RelicStatKey, value: 8, rollCount: 1 }]
            : []),
        ];

  const cached = syncCachedFlatBonuses(mainStat, defaultSubs, item.rarity, level);

  return {
    ...item,
    name: upgradedName,
    setId: item.setId || fallbackSetId,
    level,
    mainStat,
    subStats: defaultSubs,
    isSecret: item.isSecret || item.rarity === 'SECRET',
    isLocked: Boolean(item.isLocked),
    isTrash: Boolean(item.isTrash),
    atkBonus: item.atkBonus || cached.atkBonus,
    hpBonus: item.hpBonus || cached.hpBonus,
    defBonus: item.defBonus || cached.defBonus,
    spdBonus: item.spdBonus || cached.spdBonus,
  };
}

export function scoreRelicItem(
  rawItem: EquipmentItem,
  role: RiderRole = 'DPS'
): number {
  const item = normalizeRelicItem(rawItem);
  const rarityWeight: Record<Rarity, number> = {
    R: 25,
    SR: 60,
    SSR: 115,
    UR: 185,
    SECRET: 280,
  };
  let score = (rarityWeight[item.rarity] || 20) + (item.level ?? 0) * 14;

  const weightStat = (roll: RelicStatRoll, isMain: boolean) => {
    const mult = isMain ? 1.6 : 1.0;
    const isDps = role === 'DPS';
    const isTank = role === 'Tank';
    const isSupport = role === 'Support';
    switch (roll.key) {
      case 'CRIT_RATE':
        return roll.value * (isDps ? 8 : 4.5) * mult;
      case 'CRIT_DMG':
        return roll.value * (isDps ? 4.5 : 2.5) * mult;
      case 'SPD':
        return roll.value * (isSupport ? 8.8 : 7.5) * mult;
      case 'ATK_PCT':
        return roll.value * (isDps ? 5.5 : 3.5) * mult;
      case 'HP_PCT':
        return roll.value * (isTank || isSupport ? 5.2 : 2.4) * mult;
      case 'DEF_PCT':
        return roll.value * (isTank ? 5.2 : 2.0) * mult;
      case 'ATK':
        return roll.value * (isDps ? 0.9 : 0.45) * mult;
      case 'HP':
        return roll.value * (isTank || isSupport ? 0.16 : 0.08) * mult;
      case 'DEF':
        return roll.value * (isTank ? 0.95 : 0.35) * mult;
      default:
        return 0;
    }
  };

  if (item.mainStat) score += weightStat(item.mainStat, true);
  (item.subStats || []).forEach((s) => {
    score += weightStat(s, false);
  });
  return Math.round(score);
}

export function autoPickBestRelicsForHero(
  charId: string,
  role: RiderRole,
  inventory: EquipmentItem[]
): EquipmentItem[] {
  const slots: EquipSlot[] = ['helm', 'weapon', 'armor', 'relic'];
  const pool = inventory
    .map(normalizeRelicItem)
    .filter(
      (it) =>
        !it.isTrash &&
        !isRelicSetLocked(it.setId) &&
        (!it.equippedToCharId || it.equippedToCharId === charId)
    );

  const signatureSetId = getSignatureSetIdForChar(charId);

  // Score each slot candidate and prefer the Rider's matching signature set + 2-pc / 4-pc synergy
  const bySlot = new Map<EquipSlot, EquipmentItem[]>();
  slots.forEach((slot) => {
    const candidates = pool
      .filter((i) => i.slot === slot)
      .sort((a, b) => {
        const aMatch = isRelicMatchingRider(a.setId, charId) ? 1 : 0;
        const bMatch = isRelicMatchingRider(b.setId, charId) ? 1 : 0;
        const aSig = a.setId === signatureSetId ? 1 : 0;
        const bSig = b.setId === signatureSetId ? 1 : 0;
        if (bSig !== aSig) return bSig - aSig;
        if (bMatch !== aMatch) return bMatch - aMatch;
        return scoreRelicItem(b, role) - scoreRelicItem(a, role);
      });
    bySlot.set(slot, candidates);
  });

  // Evaluate best combination considering top 4 candidates per slot for signature + set synergy
  const c0 = bySlot.get('helm')?.slice(0, 4) || [];
  const c1 = bySlot.get('weapon')?.slice(0, 4) || [];
  const c2 = bySlot.get('armor')?.slice(0, 4) || [];
  const c3 = bySlot.get('relic')?.slice(0, 4) || [];

  const choicesPerSlot = [
    c0.length ? c0 : [null],
    c1.length ? c1 : [null],
    c2.length ? c2 : [null],
    c3.length ? c3 : [null],
  ];

  let bestCombo: EquipmentItem[] = [];
  let bestScore = -1;

  for (const a of choicesPerSlot[0]) {
    for (const b of choicesPerSlot[1]) {
      for (const c of choicesPerSlot[2]) {
        for (const d of choicesPerSlot[3]) {
          const picked = [a, b, c, d].filter((x): x is EquipmentItem => Boolean(x));
          if (picked.length === 0) continue;
          let total = picked.reduce((s, item) => {
            const matchBonus = item.setId === signatureSetId ? 420 : item.setId === 'evolto-blackhole' ? 480 : 0;
            return s + scoreRelicItem(item, role) + matchBonus;
          }, 0);
          const setCounts = new Map<RelicSetId, number>();
          picked.forEach((item) => {
            if (item.setId) setCounts.set(item.setId, (setCounts.get(item.setId) || 0) + 1);
          });
          setCounts.forEach((count, setId) => {
            const sigMult = setId === signatureSetId ? 1.5 : 1;
            if (count >= 4) total += Math.round(260 * sigMult);
            else if (count >= 2) total += Math.round(95 * sigMult);
          });
          if (total > bestScore) {
            bestScore = total;
            bestCombo = picked;
          }
        }
      }
    }
  }

  return bestCombo;
}

export interface EquippedSetActivation {
  set: RelicSetDefinition;
  count: number;
  has2Piece: boolean;
  has4Piece: boolean;
}

export function evaluateEquippedRelics(equipped: EquipmentItem[]) {
  const counts = new Map<RelicSetId, number>();
  let flatHp = 0;
  let flatAtk = 0;
  let flatDef = 0;
  let flatSpd = 0;
  let pctHp = 0;
  let pctAtk = 0;
  let pctDef = 0;
  let pctSpd = 0;
  let critRatePct = 0;
  let critDmgPct = 0;
  let startEnergyBonus = 0;
  let basicEnergyGainPct = 0;
  let counterDmgPct = 0;
  let energyRegenEffPct = 0;
  let shieldStrengthPct = 0;
  let multiHitDmgPct = 0;
  let healEffPct = 0;
  let regenEffPct = 0;
  let debuffedDmgPct = 0;
  let lifestealPct = 0;
  let bonusApChancePct = 0;
  let spdDiffDmgPct = 0;
  let effectResPct = 0;
  let defPenPct = 0;
  let burnDmgPct = 0;
  let followUpDmgPct = 0;
  let bossDmgCutPct = 0;

  const addRoll = (roll: RelicStatRoll) => {
    if (roll.key === 'HP') flatHp += roll.value;
    else if (roll.key === 'ATK') flatAtk += roll.value;
    else if (roll.key === 'DEF') flatDef += roll.value;
    else if (roll.key === 'SPD') flatSpd += roll.value;
    else if (roll.key === 'HP_PCT') pctHp += roll.value;
    else if (roll.key === 'ATK_PCT') pctAtk += roll.value;
    else if (roll.key === 'DEF_PCT') pctDef += roll.value;
    else if (roll.key === 'CRIT_RATE') critRatePct += roll.value;
    else if (roll.key === 'CRIT_DMG') critDmgPct += roll.value;
  };

  equipped.forEach((raw) => {
    const item = normalizeRelicItem(raw);
    if (item.setId) {
      counts.set(item.setId, (counts.get(item.setId) || 0) + 1);
    }
    if (item.mainStat) addRoll(item.mainStat);
    (item.subStats || []).forEach(addRoll);
  });

  const activeSets: EquippedSetActivation[] = [];
  const activeFourPieceSetIds: RelicSetId[] = [];
  const applyBonus = (b: RelicSetBonusStats) => {
    pctAtk += b.atkPct || 0;
    pctHp += b.hpPct || 0;
    pctDef += b.defPct || 0;
    pctSpd += b.spdPct || 0;
    critRatePct += b.critRatePct || 0;
    critDmgPct += b.critDmgPct || 0;
    startEnergyBonus += b.startEnergy || 0;
    basicEnergyGainPct += b.basicEnergyGainPct || 0;
    counterDmgPct += b.counterDmgPct || 0;
    energyRegenEffPct += b.energyRegenEffPct || 0;
    shieldStrengthPct += b.shieldStrengthPct || 0;
    multiHitDmgPct += b.multiHitDmgPct || 0;
    healEffPct += b.healEffPct || 0;
    regenEffPct += b.regenEffPct || 0;
    debuffedDmgPct += b.debuffedDmgPct || 0;
    lifestealPct += b.lifestealPct || 0;
    bonusApChancePct += b.bonusApChancePct || 0;
    spdDiffDmgPct += b.spdDiffDmgPct || 0;
    effectResPct += b.effectResPct || 0;
    defPenPct += b.defPenPct || 0;
    burnDmgPct += b.burnDmgPct || 0;
    followUpDmgPct += b.followUpDmgPct || 0;
    bossDmgCutPct += b.bossDmgCutPct || 0;
  };

  counts.forEach((count, setId) => {
    const set = RELIC_SET_MAP[setId];
    if (!set) return;
    const has2Piece = count >= 2;
    const has4Piece = count >= 4;
    if (has2Piece) applyBonus(set.twoPieceBonus);
    if (has4Piece) {
      applyBonus(set.fourPieceBonus);
      activeFourPieceSetIds.push(setId);
    }
    activeSets.push({ set, count, has2Piece, has4Piece });
  });

  return {
    flatHp,
    flatAtk,
    flatDef,
    flatSpd,
    pctHp,
    pctAtk,
    pctDef,
    pctSpd,
    critRatePct,
    critDmgPct,
    startEnergyBonus,
    basicEnergyGainPct,
    counterDmgPct,
    energyRegenEffPct,
    shieldStrengthPct,
    multiHitDmgPct,
    healEffPct,
    regenEffPct,
    debuffedDmgPct,
    lifestealPct,
    bonusApChancePct,
    spdDiffDmgPct,
    effectResPct,
    defPenPct,
    burnDmgPct,
    followUpDmgPct,
    bossDmgCutPct,
    activeFourPieceSetIds,
    activeSets,
  };
}

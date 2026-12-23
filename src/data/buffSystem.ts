import type { CharacterDefinition, RiderFormMode } from '../types/game';

export type BuffCategoryId =
  | 'STAT_BUFF'
  | 'AURA'
  | 'REGEN_HOT'
  | 'SHIELD_BARRIER'
  | 'CLEANSE_IMMUNITY'
  | 'PASSIVE_BUFF';

export type BuffIconId =
  // 1. STAT BUFF
  | 'ATK_UP'
  | 'SPEED_UP'
  | 'DEF_UP'
  | 'CRIT_UP'
  | 'RIDER_POWER_UP'
  // 2. AURA
  | 'RIDER_FIELD'
  | 'DEFENSIVE_WARD'
  | 'ACCEL_AURA'
  | 'BLAZE_AURA'
  | 'RECOVERY_AURA'
  // 3. REGEN / HoT
  | 'HP_REGEN'
  | 'ENERGY_REGEN'
  | 'NANO_REPAIR'
  | 'VITALITY_SURGE'
  | 'FULL_RECOVERY'
  // 4. SHIELD / BARRIER
  | 'RIDER_SHIELD'
  | 'ENERGY_BARRIER'
  | 'RIDER_AEGIS'
  | 'CYBER_BUBBLE'
  | 'GAUGE_GUARD'
  // 5. CLEANSE / IMMUNITY
  | 'PURIFY_RESET'
  | 'DEBUFF_IMMUNITY'
  | 'CURE_STATUS'
  | 'ANTI_HACK'
  | 'SYSTEM_RESTORE'
  // 6. PASSIVE BUFF
  | 'FINAL_FORM_REVIVE'
  | 'RIDER_COUNTER'
  | 'TACTICAL_MASTERY'
  | 'RIDER_LUCK'
  | 'IRON_BODY';

export interface BuffCategoryMeta {
  id: BuffCategoryId;
  order: number;
  titleEn: string;
  titleTh: string;
  subtitleTh: string;
  triggerRule: string;
  stackRule: string;
  accentHex: string;
  borderClass: string;
  textClass: string;
}

export interface BuffDefinition {
  id: BuffIconId;
  category: BuffCategoryId;
  slotIndex: number; // 1..5 in row
  riderName: string;
  riderSub: string;
  classicName: string;
  thLabel: string;
  shortTag: string;
  mechanicDesc: string;
  combatEffect: string;
  accentHex: string;
  secondaryHex: string;
}

export const BUFF_CATEGORIES: BuffCategoryMeta[] = [
  {
    id: 'STAT_BUFF',
    order: 1,
    titleEn: 'STAT BUFF',
    titleTh: 'เพิ่มค่าพลังพื้นฐานชั่วคราว',
    subtitleTh: 'การเพิ่มตัวเลขพื้นฐานชั่วคราว เช่น ATK Up, Speed Up, DEF Up, Crit Up และเกจพลังไรเดอร์',
    triggerRule: 'เปิดใช้งานเมื่อกดสกิล / ท่าไม้ตาย หรือบัฟทีม',
    stackRule: 'อัปเดตค่าสูงสุดและรีเฟรชจำนวนเทิร์นคงเหลือ',
    accentHex: '#F97316',
    borderClass: 'border-orange-400/55',
    textClass: 'text-orange-300',
  },
  {
    id: 'AURA',
    order: 2,
    titleEn: 'AURA',
    titleTh: 'ออร่าพื้นที่รอบตัวละคร',
    subtitleTh: 'บัฟพื้นที่ที่ส่งผลรอบตัวละครเจ้าของสกิล เพื่อนร่วมทีมที่อยู่ในสนามรบจะได้รับผลร่วมกันทันที',
    triggerRule: 'ทำงานอัตโนมัติตราบใดที่เจ้าของออร่ายังมีชีวิตอยู่',
    stackRule: 'รวมผลออร่าต่างชนิดได้ และหายไปเมื่อเจ้าของออร่าล้มลง',
    accentHex: '#FACC15',
    borderClass: 'border-amber-400/55',
    textClass: 'text-amber-300',
  },
  {
    id: 'REGEN_HOT',
    order: 3,
    titleEn: 'REGEN / HoT',
    titleTh: 'ฟื้นฟูต่อเนื่องตามเทิร์น',
    subtitleTh: 'เอฟเฟกต์ฟื้นฟูพลังชีวิต (HP) หรือเกจพลังงาน (Energy) อย่างต่อเนื่องทุกเทิร์น',
    triggerRule: 'ทำงานทุกครั้งเมื่อเริ่มต้นเทิร์นของตัวละครที่มีสถานะนี้',
    stackRule: 'แสดงจำนวนเทิร์นคงเหลือพร้อมตัวเลขฟื้นฟูสีเขียว/ฟ้า',
    accentHex: '#22C55E',
    borderClass: 'border-emerald-400/55',
    textClass: 'text-emerald-300',
  },
  {
    id: 'SHIELD_BARRIER',
    order: 4,
    titleEn: 'SHIELD / BARRIER',
    titleTh: 'โล่ป้องกันดูดซับดาเมจ',
    subtitleTh: 'สร้างเกราะพลังงานดูดซับความเสียหายแทนหลอดเลือดจริงชั่วคราว ก่อนที่ HP จริงจะลดลง',
    triggerRule: 'รับดาเมจแทนหลอดเลือดจริงและป้องกันการทะลุเกราะ',
    stackRule: 'แสดงแถบเกราะสีฟ้าซ้อนเหนือหลอด HP พร้อมตัวเลข Shield',
    accentHex: '#38BDF8',
    borderClass: 'border-sky-400/55',
    textClass: 'text-sky-300',
  },
  {
    id: 'CLEANSE_IMMUNITY',
    order: 5,
    titleEn: 'CLEANSE / IMMUNITY',
    titleTh: 'ล้างและกันสถานะผิดปกติ',
    subtitleTh: 'ลบล้างดีบัฟลดเกราะ/เผาไหม้/ใบ้ และป้องกันไม่ให้ติดสถานะผิดปกติในช่วงเวลาหนึ่ง',
    triggerRule: 'Cleanse ทำงานทันทีเมื่อร่าย ส่วน Immunity ป้องกันตลอดจำนวนเทิร์น',
    stackRule: 'ล้างดีบัฟทันทีและบล็อกดีบัฟลด DEF / Burn / Silence',
    accentHex: '#A855F7',
    borderClass: 'border-violet-400/55',
    textClass: 'text-violet-300',
  },
  {
    id: 'PASSIVE_BUFF',
    order: 6,
    titleEn: 'PASSIVE BUFF',
    titleTh: 'บัฟติดตัวทำงานอัตโนมัติ',
    subtitleTh: 'เอฟเฟกต์เสริมพลังที่ทำงานตลอดเวลาหรือทำงานอัตโนมัติตามเงื่อนไข (เช่น ชุบชีวิต, สวนกลับ) โดยไม่ต้องกดใช้',
    triggerRule: 'ติดตัวตลอดการต่อสู้ หรือทำงานทันทีเมื่อเข้าเงื่อนไข',
    stackRule: 'แสดงไอคอนติดตัวและแจ้งเตือนอัตโนมัติเมื่อทริกเกอร์ทำงาน',
    accentHex: '#EAB308',
    borderClass: 'border-yellow-400/55',
    textClass: 'text-yellow-300',
  },
];

export const BUFF_CATEGORY_MAP: Record<BuffCategoryId, BuffCategoryMeta> = Object.fromEntries(
  BUFF_CATEGORIES.map((c) => [c.id, c])
) as Record<BuffCategoryId, BuffCategoryMeta>;

export const BUFF_CATALOG: BuffDefinition[] = [
  // ==================== 1. STAT BUFF ====================
  {
    id: 'ATK_UP',
    category: 'STAT_BUFF',
    slotIndex: 1,
    riderName: 'ATK Up',
    riderSub: 'Rider Punch / Rider Kick',
    classicName: 'ATK Up',
    thLabel: 'เพิ่มพลังโจมตี',
    shortTag: 'ATK+',
    mechanicDesc: 'เสริมพลังหมัดและลูกเตะ เพิ่มค่า ATK พื้นฐานชั่วคราว',
    combatEffect: 'ATK +25% ~ +40% (2-3 เทิร์น)',
    accentHex: '#EF4444',
    secondaryHex: '#F97316',
  },
  {
    id: 'SPEED_UP',
    category: 'STAT_BUFF',
    slotIndex: 2,
    riderName: 'Speed Up',
    riderSub: 'Clock Up / Accel',
    classicName: 'Speed Up',
    thLabel: 'เร่งความเร็ว',
    shortTag: 'SPD+',
    mechanicDesc: 'เร่งความเร็วการเคลื่อนที่และลำดับเทิร์นแบบ Clock Up',
    combatEffect: 'SPD +25% (2 เทิร์น · ได้เทิร์นถี่ขึ้น)',
    accentHex: '#38BDF8',
    secondaryHex: '#FACC15',
  },
  {
    id: 'DEF_UP',
    category: 'STAT_BUFF',
    slotIndex: 3,
    riderName: 'DEF Up',
    riderSub: 'Armored Form / Full Armor',
    classicName: 'DEF Up',
    thLabel: 'เพิ่มพลังป้องกัน',
    shortTag: 'DEF+',
    mechanicDesc: 'เสริมความแข็งแกร่งของชุดเกราะ ลดความเสียหายที่ได้รับ',
    combatEffect: 'DEF +25% ~ +45% (2-3 เทิร์น)',
    accentHex: '#94A3B8',
    secondaryHex: '#38BDF8',
  },
  {
    id: 'CRIT_UP',
    category: 'STAT_BUFF',
    slotIndex: 4,
    riderName: 'Critical Up',
    riderSub: 'Critical Strike',
    classicName: 'Crit Up',
    thLabel: 'เพิ่มโอกาสคริติคอล',
    shortTag: 'CRIT+',
    mechanicDesc: 'ล็อกจุดอ่อนเป้าหมาย เพิ่มโอกาสติดคริติคอลรุนแรง',
    combatEffect: 'CRIT Rate +20% · CRIT DMG +25%',
    accentHex: '#FACC15',
    secondaryHex: '#F97316',
  },
  {
    id: 'RIDER_POWER_UP',
    category: 'STAT_BUFF',
    slotIndex: 5,
    riderName: 'Rider Power Up',
    riderSub: 'Henshin Gauge / Max Power',
    classicName: 'Mana Up',
    thLabel: 'ปลดลิมิตเข็มขัดไรเดอร์',
    shortTag: 'PWR+',
    mechanicDesc: 'อัดฉีดพลังงานเข้า Driver เพิ่มพลังโจมตีและเกจ Energy',
    combatEffect: 'ATK +18% & Energy Gain +15/Turn',
    accentHex: '#F97316',
    secondaryHex: '#FDE047',
  },

  // ==================== 2. AURA ====================
  {
    id: 'RIDER_FIELD',
    category: 'AURA',
    slotIndex: 1,
    riderName: 'Rider Field',
    riderSub: 'Rider Aura',
    classicName: 'Radiant Aura',
    thLabel: 'ออร่าเขตแดนไรเดอร์',
    shortTag: 'FIELD',
    mechanicDesc: 'แผ่สนามพลังสีทองรอบตัว เสริมพลังโจมตีให้เพื่อนร่วมทีมทุกคน',
    combatEffect: 'All Allies: ATK +12% ขณะเจ้าของออร่ายังยืนหยัด',
    accentHex: '#FACC15',
    secondaryHex: '#FB923C',
  },
  {
    id: 'DEFENSIVE_WARD',
    category: 'AURA',
    slotIndex: 2,
    riderName: 'Defensive Ward',
    riderSub: 'Barrier Aura',
    classicName: 'Protection Aura',
    thLabel: 'ออร่าเกราะพิทักษ์ทีม',
    shortTag: 'WARD',
    mechanicDesc: 'กางม่านพลังป้องกันรอบทีม ลดดาเมจที่เพื่อนร่วมทีมได้รับ',
    combatEffect: 'All Allies: DEF +14% & DMG Taken -8%',
    accentHex: '#38BDF8',
    secondaryHex: '#60A5FA',
  },
  {
    id: 'ACCEL_AURA',
    category: 'AURA',
    slotIndex: 3,
    riderName: 'Accel Aura',
    riderSub: 'Speed Field',
    classicName: 'Speed Aura',
    thLabel: 'ออร่าพายุเร่งความเร็ว',
    shortTag: 'ACCEL',
    mechanicDesc: 'สร้างกระแสลมความเร็วสูงรอบตัว เร่งจังหวะออกเทิร์นทั้งทีม',
    combatEffect: 'All Allies: SPD +12% & CRIT +5%',
    accentHex: '#2DD4BF',
    secondaryHex: '#4ADE80',
  },
  {
    id: 'BLAZE_AURA',
    category: 'AURA',
    slotIndex: 4,
    riderName: 'Fire / Blaze Aura',
    riderSub: 'Burst Aura',
    classicName: 'Damage Aura',
    thLabel: 'ออร่าเพลิงเผาผลาญ',
    shortTag: 'BLAZE',
    mechanicDesc: 'เปลวไฟรอบตัวช่วยเพิ่มแรงปะทะและเผาเกราะศัตรูเมื่อโจมตี',
    combatEffect: 'All Allies: DMG +10% & CRIT DMG +15%',
    accentHex: '#EF4444',
    secondaryHex: '#F97316',
  },
  {
    id: 'RECOVERY_AURA',
    category: 'AURA',
    slotIndex: 5,
    riderName: 'Heal / Recovery Aura',
    riderSub: 'Vitality Field',
    classicName: 'Healing Aura',
    thLabel: 'ออร่าฟื้นฟูรอบตัว',
    shortTag: 'HEAL+',
    mechanicDesc: 'ปล่อยคลื่นฟื้นฟูอ่อนๆ ช่วยสมานแผลให้เพื่อนร่วมทีมทุกเทิร์น',
    combatEffect: 'All Allies: ฟื้นฟู HP 4% ต่อเทิร์น',
    accentHex: '#4ADE80',
    secondaryHex: '#FACC15',
  },

  // ==================== 3. REGEN / HoT ====================
  {
    id: 'HP_REGEN',
    category: 'REGEN_HOT',
    slotIndex: 1,
    riderName: 'Rider HP Regen',
    riderSub: '+HP/Turn',
    classicName: 'HP Regen (HoT)',
    thLabel: 'ฟื้นฟู HP ต่อเนื่อง',
    shortTag: 'HoT',
    mechanicDesc: 'ฟื้นฟูพลังชีวิตตามเปอร์เซ็นต์ HP สูงสุดทุกต้นเทิร์น',
    combatEffect: '+8% ~ +12% Max HP ต่อเทิร์น (3 เทิร์น)',
    accentHex: '#22C55E',
    secondaryHex: '#86EFAC',
  },
  {
    id: 'ENERGY_REGEN',
    category: 'REGEN_HOT',
    slotIndex: 2,
    riderName: 'Energy / Gauge Regen',
    riderSub: 'Form Charge',
    classicName: 'MP Regen',
    thLabel: 'ชาร์จเกจท่าไม้ตายต่อเนื่อง',
    shortTag: 'EN+',
    mechanicDesc: 'เติมพลังงานเข้า Rider Driver ทุกเทิร์นเพื่อเร่งท่าไม้ตาย',
    combatEffect: '+15 ~ +20 Energy ต่อเทิร์น (3 เทิร์น)',
    accentHex: '#38BDF8',
    secondaryHex: '#818CF8',
  },
  {
    id: 'NANO_REPAIR',
    category: 'REGEN_HOT',
    slotIndex: 3,
    riderName: 'Nano-Repair',
    riderSub: 'Armor Auto-Mend',
    classicName: 'Rejuvenate',
    thLabel: 'นาโนซ่อมแซมชุดเกราะ',
    shortTag: 'NANO',
    mechanicDesc: 'ระบบนาโนแมชชีนซ่อมแซมเกราะและฟื้นฟู HP ต่อเนื่องพร้อมกัน',
    combatEffect: '+7% HP & +5% DEF ต่อเทิร์น (3 เทิร์น)',
    accentHex: '#10B981',
    secondaryHex: '#2DD4BF',
  },
  {
    id: 'VITALITY_SURGE',
    category: 'REGEN_HOT',
    slotIndex: 4,
    riderName: 'Vitality Surge',
    riderSub: 'Life Overflow',
    classicName: 'Vitality',
    thLabel: 'พลังชีวิตหลั่งไหล',
    shortTag: 'VIT+',
    mechanicDesc: 'กระตุ้นพลังฟื้นตัวระดับเซลล์ เร่งการฟื้น HP สูงสุดในเวลาสั้น',
    combatEffect: '+14% Max HP ต่อเทิร์น (2 เทิร์น)',
    accentHex: '#4ADE80',
    secondaryHex: '#A3E635',
  },
  {
    id: 'FULL_RECOVERY',
    category: 'REGEN_HOT',
    slotIndex: 5,
    riderName: 'Full Recovery',
    riderSub: 'Driver Overdrive',
    classicName: 'Mana Flow',
    thLabel: 'ฟื้นฟูสมบูรณ์แบบ',
    shortTag: 'FULL',
    mechanicDesc: 'คลื่นพลังงานจากเข็มขัดฟื้นทั้ง HP และเกจ Energy พร้อมกันทุกเทิร์น',
    combatEffect: '+8% HP & +12 Energy ต่อเทิร์น',
    accentHex: '#2DD4BF',
    secondaryHex: '#38BDF8',
  },

  // ==================== 4. SHIELD / BARRIER ====================
  {
    id: 'RIDER_SHIELD',
    category: 'SHIELD_BARRIER',
    slotIndex: 1,
    riderName: 'Rider Shield',
    riderSub: 'Armored Shield',
    classicName: 'Physical Shield',
    thLabel: 'โล่เกราะไรเดอร์',
    shortTag: 'SHLD',
    mechanicDesc: 'สร้างโล่ค่าพลังดูดซับดาเมจกายภาพและการโจมตีทั่วไปแทน HP จริง',
    combatEffect: 'ดูดซับดาเมจ 22% ~ 30% Max HP',
    accentHex: '#38BDF8',
    secondaryHex: '#EF4444',
  },
  {
    id: 'ENERGY_BARRIER',
    category: 'SHIELD_BARRIER',
    slotIndex: 2,
    riderName: 'Energy Barrier',
    riderSub: 'Form Field',
    classicName: 'Magic Barrier',
    thLabel: 'บาเรียพลังงานหกเหลี่ยม',
    shortTag: 'BARR',
    mechanicDesc: 'สร้างโดมพลังงานรังผึ้งคลุมทั้งตัว ป้องกันสกิลธาตุและคลื่นกระแทก',
    combatEffect: 'ดูดซับดาเมจ 25% Max HP (ทีม/เดี่ยว)',
    accentHex: '#22D3EE',
    secondaryHex: '#818CF8',
  },
  {
    id: 'RIDER_AEGIS',
    category: 'SHIELD_BARRIER',
    slotIndex: 3,
    riderName: 'Rider Aegis',
    riderSub: 'Ultimate Guard',
    classicName: 'Holy Shield',
    thLabel: 'โล่ศักดิ์สิทธิ์ขั้นสุดยอด',
    shortTag: 'AEGIS',
    mechanicDesc: 'โล่ทองคำระดับสูงสุด ดูดซับดาเมจหนักและเสริมความอึด',
    combatEffect: 'ดูดซับดาเมจ 38% Max HP + อมตะ/ลดดาเมจ',
    accentHex: '#FACC15',
    secondaryHex: '#F59E0B',
  },
  {
    id: 'CYBER_BUBBLE',
    category: 'SHIELD_BARRIER',
    slotIndex: 4,
    riderName: 'Cyber Bubble',
    riderSub: 'Data Dome',
    classicName: 'Bubble Shield',
    thLabel: 'ฟองบาเรียไซเบอร์',
    shortTag: 'BUBL',
    mechanicDesc: 'เกราะฟองพลังงานที่ช่วยดูดซับดาเมจและลดความแม่นยำศัตรู',
    combatEffect: 'ดูดซับดาเมจ 20% Max HP & ลดดาเมจศัตรู',
    accentHex: '#38BDF8',
    secondaryHex: '#2DD4BF',
  },
  {
    id: 'GAUGE_GUARD',
    category: 'SHIELD_BARRIER',
    slotIndex: 5,
    riderName: 'Gauge Guard',
    riderSub: 'Absorb',
    classicName: 'Aegis / Absorb',
    thLabel: 'โล่ดูดซับเป็นเกจพลัง',
    shortTag: 'ABSRB',
    mechanicDesc: 'ดูดซับแรงปะทะที่ชนโล่ให้กลายเป็นเกจ Energy สวนกลับ',
    combatEffect: 'Shield +24% HP & รับฮิตเปลี่ยนเป็น +8 Energy',
    accentHex: '#FB923C',
    secondaryHex: '#38BDF8',
  },

  // ==================== 5. CLEANSE / IMMUNITY ====================
  {
    id: 'PURIFY_RESET',
    category: 'CLEANSE_IMMUNITY',
    slotIndex: 1,
    riderName: 'Purify / Clock Reset',
    riderSub: 'Dispel Debuff',
    classicName: 'Cleanse',
    thLabel: 'ชำระล้างและรีเซ็ตสถานะ',
    shortTag: 'CLNS',
    mechanicDesc: 'ระเบิดแสงบริสุทธิ์ลบล้างดีบัฟลด DEF, เผาไหม้ และสถานะผิดปกติทันที',
    combatEffect: 'ล้าง Debuff ทั้งหมดทันที',
    accentHex: '#FDE047',
    secondaryHex: '#A855F7',
  },
  {
    id: 'DEBUFF_IMMUNITY',
    category: 'CLEANSE_IMMUNITY',
    slotIndex: 2,
    riderName: 'Debuff Immunity',
    riderSub: 'Rider Will',
    classicName: 'Debuff Immunity',
    thLabel: 'เจตจำนงต้านทานสถานะ',
    shortTag: 'IMMUN',
    mechanicDesc: 'ล็อกเกราะป้องกันไม่ให้ติดดีบัฟลดพลังหรือสถานะผิดปกติชั่วคราว',
    combatEffect: 'กันดีบัฟและสถานะผิดปกติ 100% (2 เทิร์น)',
    accentHex: '#F59E0B',
    secondaryHex: '#38BDF8',
  },
  {
    id: 'CURE_STATUS',
    category: 'CLEANSE_IMMUNITY',
    slotIndex: 3,
    riderName: 'Cure Status',
    riderSub: 'Break Chains',
    classicName: 'Status Cure',
    thLabel: 'รักษาและปลดโซ่ตรวน',
    shortTag: 'CURE',
    mechanicDesc: 'ทำลายโซ่ดีบัฟที่พันธนาการตัวละคร พร้อมฟื้นฟู HP เล็กน้อย',
    combatEffect: 'ปลดดีบัฟลด DEF/Burn/Silence + Heal 8%',
    accentHex: '#4ADE80',
    secondaryHex: '#22D3EE',
  },
  {
    id: 'ANTI_HACK',
    category: 'CLEANSE_IMMUNITY',
    slotIndex: 4,
    riderName: 'Anti-Magic / Anti-Hack',
    riderSub: 'Firewall Ward',
    classicName: 'Spell Immunity',
    thLabel: 'ไฟร์วอลล์กันเวท/แฮ็ก',
    shortTag: 'WARD',
    mechanicDesc: 'เกราะกันการแทรกแซงระบบและการโจมตีสถานะผิดปกติจากบอส',
    combatEffect: 'กันดีบัฟและสถานะเวท/แฮ็ก (2 เทิร์น)',
    accentHex: '#C084FC',
    secondaryHex: '#FACC15',
  },
  {
    id: 'SYSTEM_RESTORE',
    category: 'CLEANSE_IMMUNITY',
    slotIndex: 5,
    riderName: 'System Restore',
    riderSub: 'Full Diagnostic',
    classicName: 'Purify',
    thLabel: 'กู้คืนระบบสมบูรณ์',
    shortTag: 'RSTR',
    mechanicDesc: 'รีเซ็ตระบบต่อสู้ ล้างดีบัฟทั้งหมดและป้องกันสถานะซ้ำ 1 เทิร์น',
    combatEffect: 'ล้าง Debuff + กันสถานะ 1T + เกราะ 10%',
    accentHex: '#22D3EE',
    secondaryHex: '#38BDF8',
  },

  // ==================== 6. PASSIVE BUFF ====================
  {
    id: 'FINAL_FORM_REVIVE',
    category: 'PASSIVE_BUFF',
    slotIndex: 1,
    riderName: 'Extra Life / Final Form Revive',
    riderSub: 'Auto-Revive / Rise',
    classicName: 'Auto-Revive',
    thLabel: 'คืนชีพอัตโนมัติ (Continue)',
    shortTag: 'REVIV',
    mechanicDesc: 'เมื่อ HP เหลือ 0 จะคืนชีพทันที 1 ครั้งต่อการต่อสู้พร้อมเกจพลัง',
    combatEffect: 'ฟื้นคืนชีพอัตโนมัติ 35% HP +30 Energy (1 ครั้ง/ฉาก)',
    accentHex: '#FACC15',
    secondaryHex: '#F97316',
  },
  {
    id: 'RIDER_COUNTER',
    category: 'PASSIVE_BUFF',
    slotIndex: 2,
    riderName: 'Counter',
    riderSub: 'Rider Counter',
    classicName: 'Counter Attack',
    thLabel: 'สวนกลับอัตโนมัติ',
    shortTag: 'CNTR',
    mechanicDesc: 'เมื่อถูกศัตรูโจมตีมีโอกาสสวนกลับทันควันโดยไม่เสียเทิร์น',
    combatEffect: 'มีโอกาส 35% สวนกลับ 55% ATK เมื่อโดนโจมตี',
    accentHex: '#F97316',
    secondaryHex: '#FDE047',
  },
  {
    id: 'TACTICAL_MASTERY',
    category: 'PASSIVE_BUFF',
    slotIndex: 3,
    riderName: 'Tactical Mastery',
    riderSub: 'Rider Sense',
    classicName: 'Mastery / Focus',
    thLabel: 'ประสาทสัมผัสยุทธวิธี',
    shortTag: 'SENSE',
    mechanicDesc: 'อ่านเกมเฉียบคม เพิ่มอัตราคริติคอลและประสิทธิภาพเก็บเกจถาวร',
    combatEffect: 'CRIT Rate +10% & Energy Gain +10% ตลอดฉาก',
    accentHex: '#22D3EE',
    secondaryHex: '#EF4444',
  },
  {
    id: 'RIDER_LUCK',
    category: 'PASSIVE_BUFF',
    slotIndex: 4,
    riderName: 'Item / Drop Boost',
    riderSub: 'Rider Luck',
    classicName: 'Lucky Find',
    thLabel: 'โชคแห่งไรเดอร์',
    shortTag: 'LUCK',
    mechanicDesc: 'เพิ่มโชคในการดรอปเหรียญ Gold และไอเทมหลังจบการต่อสู้',
    combatEffect: 'Bonus Gold +15% & Lucky Drop เมื่อชนะ',
    accentHex: '#FACC15',
    secondaryHex: '#4ADE80',
  },
  {
    id: 'IRON_BODY',
    category: 'PASSIVE_BUFF',
    slotIndex: 5,
    riderName: 'Iron Body',
    riderSub: 'Form Passive',
    classicName: 'Natural Armor',
    thLabel: 'กายาเหล็กไหลติดตัว',
    shortTag: 'IRON',
    mechanicDesc: 'ร่างกายเสริมแกร่งถาวร ลดความเสียหายและต้านทานแรงกระแทก',
    combatEffect: 'ลดดาเมจที่ได้รับ 12% & DEF พื้นฐาน +10%',
    accentHex: '#4ADE80',
    secondaryHex: '#94A3B8',
  },
];

export const BUFF_MAP: Record<BuffIconId, BuffDefinition> = Object.fromEntries(
  BUFF_CATALOG.map((b) => [b.id, b])
) as Record<BuffIconId, BuffDefinition>;

export interface RiderBuffProfile {
  aura: BuffIconId;
  passive: BuffIconId;
  activeBuffs: BuffIconId[];
  signatureBuffs: BuffIconId[];
}

export const RIDER_BUFF_PROFILES: Record<string, RiderBuffProfile> = {
  // SECRET (1)
  'PR-020M': {
    aura: 'RIDER_FIELD',
    passive: 'FINAL_FORM_REVIVE',
    activeBuffs: ['DEBUFF_IMMUNITY', 'RIDER_AEGIS'],
    signatureBuffs: ['DEBUFF_IMMUNITY', 'RIDER_AEGIS', 'FINAL_FORM_REVIVE'],
  },
  // UR (7)
  'PR-001': {
    aura: 'BLAZE_AURA',
    passive: 'RIDER_COUNTER',
    activeBuffs: [],
    signatureBuffs: ['BLAZE_AURA', 'RIDER_COUNTER'],
  },
  'PR-002': {
    aura: 'RIDER_FIELD',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['RIDER_POWER_UP'],
    signatureBuffs: ['RIDER_POWER_UP', 'RIDER_FIELD'],
  },
  'PR-003': {
    aura: 'RIDER_FIELD',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['PURIFY_RESET', 'ENERGY_REGEN'],
    signatureBuffs: ['PURIFY_RESET', 'ENERGY_REGEN'],
  },
  'PR-M02': {
    aura: 'DEFENSIVE_WARD',
    passive: 'IRON_BODY',
    activeBuffs: ['ENERGY_BARRIER'],
    signatureBuffs: ['ENERGY_BARRIER', 'DEFENSIVE_WARD'],
  },
  'PR-R01': {
    aura: 'ACCEL_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['SPEED_UP'],
    signatureBuffs: ['SPEED_UP', 'ACCEL_AURA'],
  },
  'PR-R04': {
    aura: 'ACCEL_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['CRIT_UP', 'ATK_UP'],
    signatureBuffs: ['CRIT_UP', 'TACTICAL_MASTERY'],
  },
  'PR-R07': {
    aura: 'RECOVERY_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['VITALITY_SURGE'],
    signatureBuffs: ['RECOVERY_AURA', 'VITALITY_SURGE'],
  },
  // SSR (10)
  'PR-006': {
    aura: 'RIDER_FIELD',
    passive: 'RIDER_COUNTER',
    activeBuffs: ['ATK_UP'],
    signatureBuffs: ['ATK_UP', 'RIDER_COUNTER'],
  },
  'PR-004': {
    aura: 'BLAZE_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['CURE_STATUS', 'HP_REGEN'],
    signatureBuffs: ['BLAZE_AURA', 'CURE_STATUS'],
  },
  'PR-007': {
    aura: 'ACCEL_AURA',
    passive: 'RIDER_COUNTER',
    activeBuffs: ['CRIT_UP', 'VITALITY_SURGE', 'ATK_UP'],
    signatureBuffs: ['CRIT_UP', 'VITALITY_SURGE'],
  },
  'PR-005': {
    aura: 'RIDER_FIELD',
    passive: 'RIDER_LUCK',
    activeBuffs: ['RIDER_POWER_UP'],
    signatureBuffs: ['RIDER_LUCK', 'RIDER_POWER_UP'],
  },
  'PR-008': {
    aura: 'ACCEL_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['SPEED_UP'],
    signatureBuffs: ['ACCEL_AURA', 'SPEED_UP'],
  },
  'PR-L01': {
    aura: 'ACCEL_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['CYBER_BUBBLE', 'ANTI_HACK'],
    signatureBuffs: ['CYBER_BUBBLE', 'ANTI_HACK'],
  },
  'PR-M01': {
    aura: 'RIDER_FIELD',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['ANTI_HACK', 'NANO_REPAIR'],
    signatureBuffs: ['ANTI_HACK', 'NANO_REPAIR'],
  },
  'PR-R02': {
    aura: 'BLAZE_AURA',
    passive: 'RIDER_COUNTER',
    activeBuffs: ['ATK_UP'],
    signatureBuffs: ['BLAZE_AURA', 'ATK_UP'],
  },
  'PR-R03': {
    aura: 'DEFENSIVE_WARD',
    passive: 'IRON_BODY',
    activeBuffs: ['GAUGE_GUARD'],
    signatureBuffs: ['GAUGE_GUARD', 'IRON_BODY'],
  },
  'PR-R06': {
    aura: 'RECOVERY_AURA',
    passive: 'IRON_BODY',
    activeBuffs: ['HP_REGEN', 'RIDER_SHIELD', 'DEF_UP'],
    signatureBuffs: ['HP_REGEN', 'RIDER_SHIELD'],
  },
  // SR (7)
  'PR-013': {
    aura: 'ACCEL_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['SPEED_UP'],
    signatureBuffs: ['SPEED_UP', 'TACTICAL_MASTERY'],
  },
  'PR-009': {
    aura: 'ACCEL_AURA',
    passive: 'RIDER_COUNTER',
    activeBuffs: ['SPEED_UP'],
    signatureBuffs: ['RIDER_COUNTER', 'ACCEL_AURA'],
  },
  'PR-014': {
    aura: 'RIDER_FIELD',
    passive: 'RIDER_COUNTER',
    activeBuffs: ['ENERGY_REGEN', 'ATK_UP'],
    signatureBuffs: ['ENERGY_REGEN', 'ATK_UP'],
  },
  'PR-011': {
    aura: 'RIDER_FIELD',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['RIDER_POWER_UP', 'SYSTEM_RESTORE'],
    signatureBuffs: ['RIDER_POWER_UP', 'SYSTEM_RESTORE'],
  },
  'PR-010': {
    aura: 'RIDER_FIELD',
    passive: 'IRON_BODY',
    activeBuffs: ['RIDER_SHIELD', 'ATK_UP'],
    signatureBuffs: ['RIDER_SHIELD', 'RIDER_FIELD'],
  },
  'PR-012': {
    aura: 'DEFENSIVE_WARD',
    passive: 'IRON_BODY',
    activeBuffs: ['DEF_UP'],
    signatureBuffs: ['DEFENSIVE_WARD', 'IRON_BODY'],
  },
  'PR-R05': {
    aura: 'RECOVERY_AURA',
    passive: 'RIDER_LUCK',
    activeBuffs: ['CURE_STATUS', 'NANO_REPAIR'],
    signatureBuffs: ['CURE_STATUS', 'NANO_REPAIR'],
  },
  // R (6)
  'PR-015': {
    aura: 'BLAZE_AURA',
    passive: 'RIDER_COUNTER',
    activeBuffs: ['RIDER_SHIELD'],
    signatureBuffs: ['RIDER_SHIELD', 'BLAZE_AURA'],
  },
  'PR-016': {
    aura: 'ACCEL_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['SPEED_UP'],
    signatureBuffs: ['TACTICAL_MASTERY', 'SPEED_UP'],
  },
  'PR-017': {
    aura: 'DEFENSIVE_WARD',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['ENERGY_BARRIER', 'ANTI_HACK'],
    signatureBuffs: ['ENERGY_BARRIER', 'ANTI_HACK'],
  },
  'PR-018': {
    aura: 'RECOVERY_AURA',
    passive: 'FINAL_FORM_REVIVE',
    activeBuffs: ['CURE_STATUS', 'HP_REGEN'],
    signatureBuffs: ['FINAL_FORM_REVIVE', 'CURE_STATUS'],
  },
  'PR-020': {
    aura: 'RECOVERY_AURA',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['SYSTEM_RESTORE', 'CRIT_UP'],
    signatureBuffs: ['SYSTEM_RESTORE', 'RECOVERY_AURA'],
  },
  'PR-019': {
    aura: 'RIDER_FIELD',
    passive: 'TACTICAL_MASTERY',
    activeBuffs: ['DEF_UP', 'ATK_UP', 'NANO_REPAIR'],
    signatureBuffs: ['DEF_UP', 'ATK_UP', 'NANO_REPAIR'],
  },
};

export function resolveRiderBuffProfile(
  char: CharacterDefinition,
  formMode: RiderFormMode = 'BASE'
): RiderBuffProfile {
  const base = RIDER_BUFF_PROFILES[char.id];
  if (base) {
    if (formMode === 'FINAL') {
      if (char.id === 'PR-001') {
        return {
          aura: 'BLAZE_AURA',
          passive: 'FINAL_FORM_REVIVE',
          activeBuffs: [...base.activeBuffs],
          signatureBuffs: ['BLAZE_AURA', 'FINAL_FORM_REVIVE'],
        };
      }
      if (char.id === 'PR-005') {
        return {
          aura: 'BLAZE_AURA',
          passive: 'RIDER_COUNTER',
          activeBuffs: [...base.activeBuffs],
          signatureBuffs: ['BLAZE_AURA', 'RIDER_COUNTER', 'RIDER_POWER_UP'],
        };
      }
    }
    return {
      aura: base.aura,
      passive: base.passive,
      activeBuffs: [...base.activeBuffs],
      signatureBuffs: [...base.signatureBuffs],
    };
  }

  // Fallback for any custom/future Rider
  let aura: BuffIconId = 'RIDER_FIELD';
  let passive: BuffIconId = 'TACTICAL_MASTERY';
  if (char.role === 'Tank') {
    aura = 'DEFENSIVE_WARD';
    passive = 'IRON_BODY';
  } else if (char.role === 'DPS') {
    aura = char.element === 'Fire' ? 'BLAZE_AURA' : 'ACCEL_AURA';
    passive = 'RIDER_COUNTER';
  } else {
    aura = char.activeSkill.target === 'TEAM_HEAL' ? 'RECOVERY_AURA' : 'RIDER_FIELD';
    passive = 'TACTICAL_MASTERY';
  }
  return {
    aura,
    passive,
    activeBuffs: ['RIDER_POWER_UP'],
    signatureBuffs: [aura, passive],
  };
}

export function getRidersUsingBuff(buffId: BuffIconId, characters: CharacterDefinition[]): CharacterDefinition[] {
  return characters.filter((c) => {
    const pBase = resolveRiderBuffProfile(c, 'BASE');
    const pFinal = resolveRiderBuffProfile(c, 'FINAL');
    return (
      pBase.aura === buffId ||
      pBase.passive === buffId ||
      pBase.activeBuffs.includes(buffId) ||
      pBase.signatureBuffs.includes(buffId) ||
      pFinal.aura === buffId ||
      pFinal.passive === buffId ||
      pFinal.activeBuffs.includes(buffId) ||
      pFinal.signatureBuffs.includes(buffId)
    );
  });
}

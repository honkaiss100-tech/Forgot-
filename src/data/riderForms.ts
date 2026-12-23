import { CharacterDefinition, RiderFormMode, SkillDefinition } from '../types/game';

export interface RiderFormDefinition {
  charId: string;
  formName: string;
  formTitle: string;
  badgeLabel: string;
  lore: string;
  unlockViaMutekiQuest?: boolean;
  statBonus: {
    hpPct: number;
    atkPct: number;
    defPct: number;
    spdAdd: number;
    critRateAdd: number;
    critDmgAdd: number;
  };
  enhancedSkillName: string;
  enhancedUltimateName: string;
  enhancedUltimateMultBonus: number;
  basicSkillOverride?: SkillDefinition;
  activeSkillOverride?: SkillDefinition;
  ultimateSkillOverride?: SkillDefinition;
  passiveSkillOverride?: {
    name: string;
    description: string;
  };
  auraStyle: 'gold' | 'crimson' | 'prism' | 'cosmic' | 'void';
  paletteOverride: {
    armorTint: string;
    trim: string;
    visor: string;
    aura: string;
    crest: string;
  };
}

export const RIDER_FORMS: Record<string, RiderFormDefinition> = {
  'PR-001': {
    charId: 'PR-001',
    formName: 'Kuuga Ultimate Form',
    formTitle: 'Kamen Rider Kuuga · Ultimate Form',
    badgeLabel: 'ULTIMATE',
    lore: 'ร่างสุดยอดสีดำ-ทองผู้ครอบครองพลังเปลวเพลิงพลาสมา (Pyrokinesis) และเขาทองคำสี่แฉกแห่งนักรบลินโตะ',
    statBonus: { hpPct: 20, atkPct: 26, defPct: 18, spdAdd: 10, critRateAdd: 8, critDmgAdd: 25 },
    enhancedSkillName: 'Supernatural Pyrokinesis',
    enhancedUltimateName: 'Ultimate Rising Mighty Kick',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'gold',
    paletteOverride: {
      armorTint: '#111118',
      trim: '#FACC15',
      visor: '#EF4444',
      aura: '#FBBF24',
      crest: '#FDE047',
    },
  },
  'PR-002': {
    charId: 'PR-002',
    formName: 'Agito Shining Form',
    formTitle: 'Kamen Rider Agito · Shining Form',
    badgeLabel: 'SHINING',
    lore: 'ร่างวิวัฒนาการสูงสุดที่อาบแสงอาทิตย์จนเกราะเปลี่ยนเป็นสีเงิน-แดง-ทอง พร้อมดาบคู่ Shining Calibur',
    statBonus: { hpPct: 24, atkPct: 22, defPct: 20, spdAdd: 10, critRateAdd: 6, critDmgAdd: 24 },
    enhancedSkillName: 'Shining Cross Light',
    enhancedUltimateName: 'Shining Rider Twin Kick',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'gold',
    paletteOverride: {
      armorTint: '#F8FAFC',
      trim: '#F59E0B',
      visor: '#DC2626',
      aura: '#FDE68A',
      crest: '#FFFFFF',
    },
  },
  'PR-015': {
    charId: 'PR-015',
    formName: 'Ryuki Survive',
    formTitle: 'Kamen Rider Ryuki · Survive',
    badgeLabel: 'SURVIVE',
    lore: 'ปลุกการ์ด Survive Reppu ผสานพลังมังกร Dragranzer กางปีกเพลิงในโลกกระจก Mirror World',
    statBonus: { hpPct: 22, atkPct: 28, defPct: 16, spdAdd: 12, critRateAdd: 10, critDmgAdd: 25 },
    enhancedSkillName: 'Dragvisor Zwei Blaze',
    enhancedUltimateName: 'Burning Dragon Survive',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'crimson',
    paletteOverride: {
      armorTint: '#991B1B',
      trim: '#FACC15',
      visor: '#FDE047',
      aura: '#FB923C',
      crest: '#F59E0B',
    },
  },
  'PR-013': {
    charId: 'PR-013',
    formName: 'Faiz Blaster Form',
    formTitle: 'Kamen Rider Faiz · Blaster Form',
    badgeLabel: 'BLASTER',
    lore: 'ปลดปล่อย Photon Blood สีแดงทั่วร่างพร้อมปีกไอพ่น Photon Field Floater และปืนใหญ่ Faiz Blaster',
    statBonus: { hpPct: 18, atkPct: 28, defPct: 16, spdAdd: 14, critRateAdd: 10, critDmgAdd: 28 },
    enhancedSkillName: 'Photon Buster Discharge',
    enhancedUltimateName: 'Blaster Crimson Smash',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'crimson',
    paletteOverride: {
      armorTint: '#DC2626',
      trim: '#FDE047',
      visor: '#FEF08A',
      aura: '#EF4444',
      crest: '#FACC15',
    },
  },
  'PR-006': {
    charId: 'PR-006',
    formName: 'Blade King Form',
    formTitle: 'Kamen Rider Blade · King Form',
    badgeLabel: 'KING',
    lore: 'ผสานพลังอันเดดโพดำทั้ง 13 ตน เกิดเป็นเกราะทองคำและดาบจักรพรรดิ King Rouzer',
    statBonus: { hpPct: 28, atkPct: 20, defPct: 28, spdAdd: 8, critRateAdd: 6, critDmgAdd: 20 },
    enhancedSkillName: 'Royal Straight Flush',
    enhancedUltimateName: 'King Form Royal Flush',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'gold',
    paletteOverride: {
      armorTint: '#D97706',
      trim: '#FEF08A',
      visor: '#38BDF8',
      aura: '#FBBF24',
      crest: '#FDE047',
    },
  },
  'PR-004': {
    charId: 'PR-004',
    formName: 'Armed Hibiki',
    formTitle: 'Kamen Rider Hibiki · Armed Hibiki',
    badgeLabel: 'ARMED',
    lore: 'รวมพลังดาบเสียง Armed Saber เข้ากับร่างกายนักรบอสูรแดง-ทองคำตีคลื่นเสียงบริสุทธิ์ระดับสูงสุด',
    statBonus: { hpPct: 20, atkPct: 28, defPct: 18, spdAdd: 10, critRateAdd: 10, critDmgAdd: 30 },
    enhancedSkillName: 'Armed Ongeki Wave',
    enhancedUltimateName: 'Kishin Kakusei Slash',
    enhancedUltimateMultBonus: 0.7,
    auraStyle: 'crimson',
    paletteOverride: {
      armorTint: '#991B1B',
      trim: '#F59E0B',
      visor: '#F472B6',
      aura: '#FB7185',
      crest: '#FDE047',
    },
  },
  'PR-009': {
    charId: 'PR-009',
    formName: 'Kabuto Hyper Form',
    formTitle: 'Kamen Rider Kabuto · Hyper Form',
    badgeLabel: 'HYPER',
    lore: 'ปลดล็อก Hyper Zecter เข้าสู่สภาวะ Hyper Clock Up เหนือกาลเวลาพร้อมดาบ Perfect Zecter',
    statBonus: { hpPct: 18, atkPct: 26, defPct: 16, spdAdd: 22, critRateAdd: 10, critDmgAdd: 28 },
    enhancedSkillName: 'Hyper Clock Up',
    enhancedUltimateName: 'Maximum Hyper Cyclone',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'cosmic',
    paletteOverride: {
      armorTint: '#E11D48',
      trim: '#38BDF8',
      visor: '#60A5FA',
      aura: '#38BDF8',
      crest: '#7DD3FC',
    },
  },
  'PR-014': {
    charId: 'PR-014',
    formName: 'Den-O Liner Form',
    formTitle: 'Kamen Rider Den-O · Liner Form',
    badgeLabel: 'LINER',
    lore: 'ผสานจิตวิญญาณทั้ง 4 อิมาจินเข้ากับดาบ DenKamen Sword พุ่งทะยานด้วยพลังขบวนรถไฟกาลเวลา',
    statBonus: { hpPct: 20, atkPct: 25, defPct: 18, spdAdd: 16, critRateAdd: 10, critDmgAdd: 24 },
    enhancedSkillName: 'DenKamen Full Throttle',
    enhancedUltimateName: 'Full Charge Train Slash',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'crimson',
    paletteOverride: {
      armorTint: '#B91C1C',
      trim: '#F8FAFC',
      visor: '#FACC15',
      aura: '#F87171',
      crest: '#FFFFFF',
    },
  },
  'PR-007': {
    charId: 'PR-007',
    formName: 'Kiva Emperor Form',
    formTitle: 'Kamen Rider Kiva · Emperor Form',
    badgeLabel: 'EMPEROR',
    lore: 'ปลดโซ่ผนึกทัตสึล็อต เผยเกราะจักรพรรดิแวมไพร์สีทอง-แดงพร้อมดาบราชันย์ Zanvat Sword',
    statBonus: { hpPct: 20, atkPct: 28, defPct: 18, spdAdd: 12, critRateAdd: 12, critDmgAdd: 30 },
    enhancedSkillName: 'Zanvat Imperial Fang',
    enhancedUltimateName: 'Final Zanvat Slash',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'gold',
    paletteOverride: {
      armorTint: '#CA8A04',
      trim: '#FEF08A',
      visor: '#EF4444',
      aura: '#FACC15',
      crest: '#FDE047',
    },
  },
  'PR-011': {
    charId: 'PR-011',
    formName: 'Decade Complete Form',
    formTitle: 'Kamen Rider Decade · Complete Form',
    badgeLabel: 'COMPLETE',
    lore: 'สแกน K-Touch เรียกพลังสุดยอดร่างไรเดอร์เฮเซทั้ง 9 ยุคมาประดับบนเกราะผู้ทำลายล้าง',
    statBonus: { hpPct: 20, atkPct: 26, defPct: 18, spdAdd: 14, critRateAdd: 12, critDmgAdd: 26 },
    enhancedSkillName: 'Final Attack Ride Combo',
    enhancedUltimateName: 'Dimension Shoot Complete',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'prism',
    paletteOverride: {
      armorTint: '#E879F9',
      trim: '#F8FAFC',
      visor: '#22C55E',
      aura: '#EC4899',
      crest: '#F472B6',
    },
  },
  'PR-016': {
    charId: 'PR-016',
    formName: 'W CycloneJoker Xtreme',
    formTitle: 'Kamen Rider W · CycloneJoker Xtreme',
    badgeLabel: 'XTREME',
    lore: 'Xtreme Memory เปิดแกนกลางคริสตัลสายรุ้งแห่งโลก Gaia Library เชื่อมข้อมูลทุกความทรงจำ',
    statBonus: { hpPct: 26, atkPct: 20, defPct: 26, spdAdd: 12, critRateAdd: 8, critDmgAdd: 22 },
    enhancedSkillName: 'Xtreme Prism Guard',
    enhancedUltimateName: 'Double Xtreme Kick',
    enhancedUltimateMultBonus: 0.55,
    auraStyle: 'prism',
    paletteOverride: {
      armorTint: '#10B981',
      trim: '#E2E8F0',
      visor: '#F43F5E',
      aura: '#34D399',
      crest: '#A7F3D0',
    },
  },
  'PR-005': {
    charId: 'PR-005',
    formName: 'OOO PuToTyra Combo',
    formTitle: 'Kamen Rider OOO · PuToTyra Combo',
    badgeLabel: 'PUTOTYRA',
    lore: 'รวมพลังคอร์เมดัลสีม่วง Ptera-Tricera-Tyranno ปลดปล่อยพลังเยือกแข็งและขวาน Medagabryu ทำลายคอร์เมดัล',
    statBonus: { hpPct: 24, atkPct: 24, defPct: 20, spdAdd: 12, critRateAdd: 8, critDmgAdd: 25 },
    enhancedSkillName: 'Medagabryu Resonance',
    enhancedUltimateName: 'Strain Doom Scanning',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'void',
    paletteOverride: {
      armorTint: '#7E22CE',
      trim: '#E2E8F0',
      visor: '#22D3EE',
      aura: '#A855F7',
      crest: '#E879F9',
    },
  },
  'PR-010': {
    charId: 'PR-010',
    formName: 'Fourze Cosmic States',
    formTitle: 'Kamen Rider Fourze · Cosmic States',
    badgeLabel: 'COSMIC',
    lore: 'เชื่อมสายสัมพันธ์ Astro Switch ทั้ง 40 ชิ้นเปลี่ยนเป็นเกราะอวกาศสีฟ้าครามพร้อมดาบ Barizun Sword',
    statBonus: { hpPct: 26, atkPct: 22, defPct: 26, spdAdd: 10, critRateAdd: 8, critDmgAdd: 22 },
    enhancedSkillName: 'Cosmic Warp Shield',
    enhancedUltimateName: 'Rider Super Galaxy Finish',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'cosmic',
    paletteOverride: {
      armorTint: '#0284C7',
      trim: '#F8FAFC',
      visor: '#FACC15',
      aura: '#38BDF8',
      crest: '#BAE6FD',
    },
  },
  'PR-017': {
    charId: 'PR-017',
    formName: 'Wizard Infinity Style',
    formTitle: 'Kamen Rider Wizard · Infinity Style',
    badgeLabel: 'INFINITY',
    lore: 'อัญมณีแห่งความหวังแปรเปลี่ยนเป็นเกราะเพชรสีเงินครามที่ต้านทานเวทมืดและถือขวานเวท AxCalibur',
    statBonus: { hpPct: 26, atkPct: 22, defPct: 26, spdAdd: 12, critRateAdd: 8, critDmgAdd: 25 },
    enhancedSkillName: 'Infinity Diamond Ward',
    enhancedUltimateName: 'Dragon Shining Slash',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'cosmic',
    paletteOverride: {
      armorTint: '#38BDF8',
      trim: '#F8FAFC',
      visor: '#67E8F9',
      aura: '#7DD3FC',
      crest: '#FFFFFF',
    },
  },
  'PR-012': {
    charId: 'PR-012',
    formName: 'Gaim Kiwami Arms',
    formTitle: 'Kamen Rider Gaim · Kiwami Arms',
    badgeLabel: 'KIWAMI',
    lore: 'จ้าวแห่งผลไม้ต้องห้าม Fruit Basket สวมเกราะขุนศึกสีเงิน-รุ้งที่เรียกอาวุธทุก Arms มาต่อสู้ได้',
    statBonus: { hpPct: 22, atkPct: 26, defPct: 20, spdAdd: 12, critRateAdd: 10, critDmgAdd: 26 },
    enhancedSkillName: 'Dai-Shogun Decree',
    enhancedUltimateName: 'Kiwami Sparkling Finisher',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'prism',
    paletteOverride: {
      armorTint: '#E2E8F0',
      trim: '#F59E0B',
      visor: '#F97316',
      aura: '#FBBF24',
      crest: '#FDE047',
    },
  },
  'PR-008': {
    charId: 'PR-008',
    formName: 'Drive Type Tridoron',
    formTitle: 'Kamen Rider Drive · Type Tridoron',
    badgeLabel: 'TRIDORON',
    lore: 'รวมร่างกับซูเปอร์คาร์ Tridoron ด้วยพลัง Shift Tridoron เร่งสปีดทะลุพิกัดพร้อมพวงมาลัย-ปืนประสาน',
    statBonus: { hpPct: 20, atkPct: 26, defPct: 18, spdAdd: 18, critRateAdd: 10, critDmgAdd: 25 },
    enhancedSkillName: 'Type Tridoron Overdrive',
    enhancedUltimateName: 'Trailer Cannon Full Throttle',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'crimson',
    paletteOverride: {
      armorTint: '#EF4444',
      trim: '#FACC15',
      visor: '#FFFFFF',
      aura: '#F43F5E',
      crest: '#FDE047',
    },
  },
  'PR-018': {
    charId: 'PR-018',
    formName: 'Ghost Mugen Damashii',
    formTitle: 'Kamen Rider Ghost · Mugen Damashii',
    badgeLabel: 'MUGEN',
    lore: 'พลังชีวิตไร้ขีดจำกัดจากอารมณ์ความรู้สึกทั้ง 7 ส่องประกายคริสตัลสีขาว-รุ้งกลางสมรภูมิ',
    statBonus: { hpPct: 22, atkPct: 26, defPct: 18, spdAdd: 14, critRateAdd: 10, critDmgAdd: 26 },
    enhancedSkillName: 'Mugen Seven Emotions',
    enhancedUltimateName: 'God Omega Drive',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'prism',
    paletteOverride: {
      armorTint: '#F8FAFC',
      trim: '#E879F9',
      visor: '#38BDF8',
      aura: '#C084FC',
      crest: '#FFFFFF',
    },
  },
  'PR-019': {
    charId: 'PR-019',
    formName: 'Build Genius Form',
    formTitle: 'Kamen Rider Build · Genius Form',
    badgeLabel: 'GENIUS',
    lore: 'รวมพลัง 60 Fullbottle ใน Genius Fullbottle เกราะสีขาวประดับหลอดพลังสีรุ้งเร่งสมการความเร็วสูงสุด',
    statBonus: { hpPct: 26, atkPct: 22, defPct: 22, spdAdd: 16, critRateAdd: 8, critDmgAdd: 24 },
    enhancedSkillName: 'Genius Miracle Equation',
    enhancedUltimateName: 'Genius Finish Overload',
    enhancedUltimateMultBonus: 0.6,
    auraStyle: 'prism',
    paletteOverride: {
      armorTint: '#F8FAFC',
      trim: '#22D3EE',
      visor: '#EC4899',
      aura: '#38BDF8',
      crest: '#67E8F9',
    },
  },
  'PR-003': {
    charId: 'PR-003',
    formName: 'Grand Zi-O',
    formTitle: 'Kamen Rider Zi-O · Grand Zi-O',
    badgeLabel: 'GRAND',
    lore: 'ร่างสุดยอดแห่งราชันย์เวลาผู้รวบรวมรูปสลักทองคำของมาสค์ไรเดอร์ยุคเฮเซทั้ง 20 คนไว้ทั่วเกราะผ่าน Grand Zi-O Ridewatch',
    statBonus: { hpPct: 24, atkPct: 30, defPct: 22, spdAdd: 14, critRateAdd: 12, critDmgAdd: 34 },
    enhancedSkillName: 'Grand Heisei Summon',
    enhancedUltimateName: 'All Twenty Time Break',
    enhancedUltimateMultBonus: 0.75,
    auraStyle: 'gold',
    paletteOverride: {
      armorTint: '#EAB308',
      trim: '#FEF08A',
      visor: '#EC4899',
      aura: '#FACC15',
      crest: '#FFFFFF',
    },
  },
  'PR-L01': {
    charId: 'PR-L01',
    formName: 'Zeztz Over-Vanish',
    formTitle: 'Kamen Rider Zeztz · Over-Vanish Mode',
    badgeLabel: 'OVER-VANISH',
    lore: 'ปลดล็อก Capsem ระดับสูงสุดในโลก Lucid Dream ร่างสีฟ้าคราม-เงินเรืองแสงทะลุมิติความฝัน',
    statBonus: { hpPct: 22, atkPct: 26, defPct: 20, spdAdd: 16, critRateAdd: 12, critDmgAdd: 28 },
    enhancedSkillName: 'Over-Capsem Shatter',
    enhancedUltimateName: 'Lucid Over-Vanish Requiem',
    enhancedUltimateMultBonus: 0.65,
    auraStyle: 'cosmic',
    paletteOverride: {
      armorTint: '#0D9488',
      trim: '#5EEAD4',
      visor: '#F43F5E',
      aura: '#2DD4BF',
      crest: '#99F6E4',
    },
  },
};

export function getRiderFormDef(charId: string): RiderFormDefinition | null {
  return RIDER_FORMS[charId] || null;
}

export function getDisplayRiderName(
  char: CharacterDefinition,
  formMode?: RiderFormMode
): string {
  if (formMode === 'FINAL') {
    const form = RIDER_FORMS[char.id];
    if (form) return form.formName;
  }
  return char.name;
}

export function getEffectiveSkills(
  char: CharacterDefinition,
  formMode?: RiderFormMode
) {
  const form = formMode === 'FINAL' ? RIDER_FORMS[char.id] : null;
  return {
    basicSkill: form?.basicSkillOverride || char.basicSkill,
    activeSkill: form?.activeSkillOverride || char.activeSkill,
    ultimateSkill: form?.ultimateSkillOverride || char.ultimateSkill,
    passiveSkill: form?.passiveSkillOverride || char.passiveSkill,
  };
}

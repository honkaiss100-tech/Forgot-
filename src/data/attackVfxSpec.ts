import type {
  CharacterDefinition,
  ElementType,
  RiderFormMode,
  SkillDefinition,
} from '../types/game';

export type AttackVfxType =
  | 'NORMAL_ATTACK'
  | 'SKILL_ATTACK'
  | 'SPECIAL_ATTACK'
  | 'ULTIMATE_ATTACK'
  | 'RIDER_KICK_MELEE'
  | 'RANGED_ATTACK'
  | 'AREA_ATTACK'
  | 'DEBUFF_SUPPORT_ATTACK'
  | 'CRITICAL_HIT'
  | 'COMBO_ATTACK'
  | 'FINISHER_OVERKILL';

export type AttackVfxPhase = 'START' | 'ATTACK' | 'IMPACT' | 'END';

export type AttackColorMode = 'RIDER' | 'CONCEPT';

export interface AttackVfxPalette {
  /** Deep outer pixel halo / dark outline tone */
  deep: string;
  /** Main body energy color */
  primary: string;
  /** Secondary signature energy color (dual/tri-color Riders) */
  secondary: string;
  /** Inner bright rim before hot core */
  bright: string;
  /** Accent sparks, reticles, floating pixel squares */
  accent: string;
  /** Hot white/tinted center pixel core */
  core: string;
}

export interface AttackVfxSpec {
  id: AttackVfxType;
  order: number;
  nameEn: string;
  nameTh: string;
  shortLabel: string;
  defaultPalette: AttackVfxPalette;
  fps: number;
  shapeSummaryTh: string;
  startDescTh: string;
  attackDescTh: string;
  impactDescTh: string;
  endDescTh: string;
  usageTh: string;
  badgeText?: 'CRITICAL!' | 'OVERKILL!';
  isArenaWide?: boolean;
  isMultiTarget?: boolean;
}

export const ATTACK_VFX_CONCEPT_SHEET_PATH =
  '/assets/aistudio/E2E62ADC-4C3B-4589-860F-C6648D869252_268e3f5f.png';

/** Single sprite-sheet cell dimensions (wide 2:1 horizontal arena stage) */
export const ATTACK_VFX_CELL_W = 128;
export const ATTACK_VFX_CELL_H = 64;
export const ATTACK_VFX_COLS = 4;
export const ATTACK_VFX_ROWS = 4;

export const ATTACK_VFX_PHASE_ORDER: AttackVfxPhase[] = ['START', 'ATTACK', 'IMPACT', 'END'];

export const ATTACK_VFX_PHASE_ROW: Record<AttackVfxPhase, number> = {
  START: 0,
  ATTACK: 1,
  IMPACT: 2,
  END: 3,
};

export const ATTACK_VFX_FRAME_COUNTS: Record<AttackVfxPhase, number> = {
  START: 3,
  ATTACK: 4,
  IMPACT: 4,
  END: 3,
};

/** 5 Riders with dedicated cinematic ultimate cutscenes */
export const CINEMATIC_RIDER_IDS = new Set<string>([
  'PR-020',
  'PR-020M',
  'PR-L01',
  'PR-019',
  'PR-005',
]);

export const CINEMATIC_RIDER_ORDER: string[] = [
  'PR-001',
  'PR-020',
  'PR-020M',
  'PR-L01',
  'PR-019',
  'PR-005',
];

export const ATTACK_VFX_ORDER: AttackVfxType[] = [
  'NORMAL_ATTACK',
  'SKILL_ATTACK',
  'SPECIAL_ATTACK',
  'ULTIMATE_ATTACK',
  'RIDER_KICK_MELEE',
  'RANGED_ATTACK',
  'AREA_ATTACK',
  'DEBUFF_SUPPORT_ATTACK',
  'CRITICAL_HIT',
  'COMBO_ATTACK',
  'FINISHER_OVERKILL',
];

export const ATTACK_VFX_SPECS: Record<AttackVfxType, AttackVfxSpec> = {
  NORMAL_ATTACK: {
    id: 'NORMAL_ATTACK',
    order: 1,
    nameEn: 'Normal Attack',
    nameTh: 'โจมตีปกติ',
    shortLabel: 'Normal',
    fps: 13,
    defaultPalette: {
      deep: '#881337',
      primary: '#F43F5E',
      secondary: '#FB7185',
      bright: '#FECDD3',
      accent: '#FDA4AF',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'คลื่นฟันเสี้ยวโค้งคมกริบ จบด้วยแฉกดาวกระแทกตรงจุด',
    startDescTh: 'ประกายแสงรวมที่อาวุธและวงแหวนพื้นเบา ๆ',
    attackDescTh: 'ตวัดคลื่นฟันรูปพระจันทร์เสี้ยวพุ่งตัดหน้า',
    impactDescTh: 'ระเบิดแฉกดาวปลายแหลมและสะเก็ดไฟเฉียง',
    endDescTh: 'เศษพิกเซลแตกกระจายและประกายจางหาย',
    usageTh: 'Basic Attack ปกติ (0 AP / ฟื้น +1 AP)',
  },
  SKILL_ATTACK: {
    id: 'SKILL_ATTACK',
    order: 2,
    nameEn: 'Skill Attack',
    nameTh: 'โจมตีด้วยสกิล',
    shortLabel: 'Skill',
    fps: 13,
    defaultPalette: {
      deep: '#1E3A8A',
      primary: '#2563EB',
      secondary: '#38BDF8',
      bright: '#BAE6FD',
      accent: '#7DD3FC',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'รอยฟันโค้งรูปตัว S/Z พุ่งหอกพลังงานและเสี้ยวแนวตั้ง',
    startDescTh: 'เส้นสายพลังงานหมุนรวมรอบตัวก่อนพุ่งทะยาน',
    attackDescTh: 'ลากคลื่นโค้ง S-Curve ตามด้วยหอกพุ่งและเสี้ยวตั้ง',
    impactDescTh: 'แฉกพลังงานหนาแน่นแตกกระจายพร้อมเส้นสปีดไลน์',
    endDescTh: 'สะเก็ดพิกเซลฟุ้งออกด้านข้างแล้วจางหาย',
    usageTh: 'Active Skill โจมตีเดี่ยว (1 AP)',
  },
  SPECIAL_ATTACK: {
    id: 'SPECIAL_ATTACK',
    order: 3,
    nameEn: 'Special Attack',
    nameTh: 'โจมตีพิเศษ',
    shortLabel: 'Special',
    fps: 12,
    defaultPalette: {
      deep: '#92400E',
      primary: '#F59E0B',
      secondary: '#FACC15',
      bright: '#FEF08A',
      accent: '#FDE047',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'ชาร์จเปลวพลัง ปล่อยลำแสงเจาะทะลุ และวงคลื่นกระแทกตั้ง',
    startDescTh: 'ออร่าเปลวพลังงานลุกโชนรอบไรเดอร์',
    attackDescTh: 'ยิงลำแสงแนวนอนความเข้มสูงเจาะตรงสู่เป้าหมาย',
    impactDescTh: 'วงแหวนคลื่นกระแทกแนวตั้งขยายตัวพร้อมรังสีแฉก',
    endDescTh: 'ละอองแสงสีทองและเศษพิกเซลลอยสลาย',
    usageTh: 'Active Skill แรงพิเศษ (2 AP) หรือสกิลบัฟโจมตี',
    isArenaWide: true,
  },
  ULTIMATE_ATTACK: {
    id: 'ULTIMATE_ATTACK',
    order: 4,
    nameEn: 'Ultimate Attack',
    nameTh: 'ท่าไม้ตาย',
    shortLabel: 'Ultimate',
    fps: 12,
    defaultPalette: {
      deep: '#581C87',
      primary: '#A855F7',
      secondary: '#E879F9',
      bright: '#F5D0FE',
      accent: '#C084FC',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'ออร่าปะทุ ลำแสงเฉียงทะลุฟ้า + เป้าเล็ง และเสาพลังระเบิดสูง',
    startDescTh: 'ออร่าแหลมปะทุรอบตัวพร้อมเสาแสงพื้น',
    attackDescTh: 'ลำแสงเฉียงพุ่งจากฟ้าพร้อมวงเป้าเล็งแบ่งส่วน',
    impactDescTh: 'เสาพลังงานหลายลำพุ่งขึ้นฟ้าพร้อมกล่องพิกเซลลอย',
    endDescTh: 'เศษพิกเซลสี่เหลี่ยมลอยขึ้นสูงแล้วแตกสลาย',
    usageTh: 'Ultimate Skill ระดับไม้ตายหลักของไรเดอร์',
    isArenaWide: true,
    isMultiTarget: true,
  },
  RIDER_KICK_MELEE: {
    id: 'RIDER_KICK_MELEE',
    order: 5,
    nameEn: 'Rider Kick / Melee',
    nameTh: 'ไรเดอร์คิก / ประชิด',
    shortLabel: 'Kick',
    fps: 14,
    defaultPalette: {
      deep: '#991B1B',
      primary: '#EF4444',
      secondary: '#FB7185',
      bright: '#FECACA',
      accent: '#FDE047',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'คลื่นแส้ภาพติดตาคู่ ดาวหางเสี้ยวพุ่งชน และดาวระเบิดประชิด',
    startDescTh: 'คลื่นโค้งภาพติดตาสะสมแรงเหวี่ยงรอบขา/หมัด',
    attackDescTh: 'พุ่งทะยานเป็นเสี้ยวดาวหางพร้อมเส้นลมคู่',
    impactDescTh: 'แฉกดาวกระแทกรุนแรงและสะเก็ดเศษพลังพุ่งกระจาย',
    endDescTh: 'เศษพิกเซลและประกายไฟร้อนค่อย ๆ ดับลง',
    usageTh: 'ท่าเตะ/หมัดประชิด และ Rider Kick เป้าหมายเดี่ยว',
  },
  RANGED_ATTACK: {
    id: 'RANGED_ATTACK',
    order: 6,
    nameEn: 'Ranged Attack',
    nameTh: 'โจมตีระยะไกล',
    shortLabel: 'Ranged',
    fps: 14,
    defaultPalette: {
      deep: '#0C4A6E',
      primary: '#0EA5E9',
      secondary: '#38BDF8',
      bright: '#BAE6FD',
      accent: '#67E8F9',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'แสงแฟลชปากกระบอก วงแหวนแรงถีบคู่ กระสุนพลาสมา และการแตกตัว',
    startDescTh: 'จุดแสงรวมพลังงานที่ปลายกระบอกปืน',
    attackDescTh: 'วงแหวนโซนิกแรงถีบคู่พร้อมกระสุนพลาสมาทรงยาวพุ่งไป',
    impactDescTh: 'ระเบิดแฉกพลาสมาคมชัดและสะเก็ดฟ้ากระจาย',
    endDescTh: 'ประจุพิกเซลเล็ก ๆ แตกสลายกลางอากาศ',
    usageTh: 'สกิลยิงปืน บลาสเตอร์ หรือกระสุนพลังงานระยะไกล',
    isArenaWide: true,
  },
  AREA_ATTACK: {
    id: 'AREA_ATTACK',
    order: 7,
    nameEn: 'Area Attack',
    nameTh: 'โจมตีหมู่ (AoE)',
    shortLabel: 'Area',
    fps: 12,
    defaultPalette: {
      deep: '#065F46',
      primary: '#10B981',
      secondary: '#4ADE80',
      bright: '#BBF7D0',
      accent: '#6EE7B7',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'คลื่นพื้นเสี้ยวโค้ง วงแหวนพื้นกว้าง และเสาพลังพุ่งขึ้นทั้งแถว',
    startDescTh: 'กวาดคลื่นพลังงานเลียดพื้นเตรียมปลดปล่อย',
    attackDescTh: 'คลื่นวงพื้นพุ่งแผ่ออกครอบคลุมแนวศัตรู',
    impactDescTh: 'วงแหวนพื้นเรืองแสงกว้างพร้อมเสาพลังตั้งตรงหลายต้น',
    endDescTh: 'ประกายแสงและเศษพิกเซลลอยขึ้นเหนือพื้นแล้วจาง',
    usageTh: 'สกิลโจมตีศัตรูทุกตัว (ALL_ENEMIES)',
    isArenaWide: true,
    isMultiTarget: true,
  },
  DEBUFF_SUPPORT_ATTACK: {
    id: 'DEBUFF_SUPPORT_ATTACK',
    order: 8,
    nameEn: 'Debuff / Support Attack',
    nameTh: 'ดีบัฟ / ลดสถานะ',
    shortLabel: 'Debuff',
    fps: 12,
    defaultPalette: {
      deep: '#4C1D95',
      primary: '#9333EA',
      secondary: '#C084FC',
      bright: '#E9D5FF',
      accent: '#F0ABFC',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'เส้นคลื่นคำสาป วงเวทพื้นกว้าง และลูกศรลง ↓ เหนือศัตรู',
    startDescTh: 'รวมคลื่นรบกวนสีหม่นและวงสัญลักษณ์หน้าผู้ร่าย',
    attackDescTh: 'ส่งเส้นพลังงานกดทับพุ่งสู่เป้าหมาย',
    impactDescTh: 'วงแหวนพื้นเรืองแสงพร้อมลูกศรพิกเซล ↓ กดทับศัตรู',
    endDescTh: 'ละอองคำสาปและเศษพิกเซลลอยแตกหายไป',
    usageTh: 'สกิลลดเกราะ/ลดความเร็ว/ลบสถานะศัตรู',
    isArenaWide: true,
    isMultiTarget: true,
  },
  CRITICAL_HIT: {
    id: 'CRITICAL_HIT',
    order: 9,
    nameEn: 'Critical Hit',
    nameTh: 'โจมตีคริติคอล',
    shortLabel: 'Critical',
    fps: 13,
    defaultPalette: {
      deep: '#92400E',
      primary: '#F59E0B',
      secondary: '#FDE047',
      bright: '#FEF9C3',
      accent: '#FB923C',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'เส้นฟันเฉียงหนักหน่วง แฟลร์ระเบิดหยักใหญ่ และป้าย CRITICAL!',
    startDescTh: 'ประกายกากบาทเฉียบคมเร่งแสงก่อนฟาด',
    attackDescTh: 'เส้นฟันเฉียงความเร็วสูงสว่างวาบตัดเป้าหมาย',
    impactDescTh: 'แฟลร์ระเบิดขนาดใหญ่พร้อมแบนเนอร์พิกเซล CRITICAL!',
    endDescTh: 'เศษแสงสีทองแตกกระจายและจางหาย',
    usageTh: 'ทำงานอัตโนมัติเมื่อการโจมตีติด Critical',
    badgeText: 'CRITICAL!',
  },
  COMBO_ATTACK: {
    id: 'COMBO_ATTACK',
    order: 10,
    nameEn: 'Combo Attack',
    nameTh: 'โจมตีต่อเนื่อง (Combo)',
    shortLabel: 'Combo',
    fps: 14,
    defaultPalette: {
      deep: '#1E3A8A',
      primary: '#2563EB',
      secondary: '#38BDF8',
      bright: '#BAE6FD',
      accent: '#60A5FA',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'รอยฟันเฉียงไขว้ 3 ทิศทาง ต่อด้วยเสี้ยวปิดท้ายและเส้นสปีดไลน์',
    startDescTh: 'แสงเร่งจังหวะฟันต่อเนื่องปรากฏเป็นคู่',
    attackDescTh: 'รอยฟันเฉียงตัดสลับ 3 มุมอย่างรวดเร็ว',
    impactDescTh: 'คลื่นฟันกากบาทกว้างพร้อมสาดเส้นความเร็วแน่นหนา',
    endDescTh: 'ประกายเฉียงและเศษพิกเซลแตกหายตามแรงเฉือน',
    usageTh: 'สกิลโจมตีหลายฮิต (Multi-hit / Follow-up)',
  },
  FINISHER_OVERKILL: {
    id: 'FINISHER_OVERKILL',
    order: 11,
    nameEn: 'Finisher / Overkill',
    nameTh: 'ปิดฉาก / โอเวอร์คิล',
    shortLabel: 'Overkill',
    fps: 12,
    defaultPalette: {
      deep: '#831843',
      primary: '#EC4899',
      secondary: '#EF4444',
      bright: '#FDA4AF',
      accent: '#FACC15',
      core: '#FFFFFF',
    },
    shapeSummaryTh: 'ลำแสงยักษ์จากฟ้า + วงพื้นซ้อน ระเบิดดาวทำลายล้าง และป้าย OVERKILL!',
    startDescTh: 'พลังงานเข้มข้นบีบอัดเหนือศีรษะและรอบพื้น',
    attackDescTh: 'ลำแสงแนวตั้งขนาดยักษ์พุ่งจากฟ้าลงสู่วงแหวนซ้อน',
    impactDescTh: 'ระเบิดดาวทำลายล้างเต็มจอพร้อมแบนเนอร์ OVERKILL!',
    endDescTh: 'เศษพิกเซลและสะเก็ดแสงปะทุสลายรอบบริเวณ',
    usageTh: 'ทำงานอัตโนมัติเมื่อปิดฉากศัตรูตัวสุดท้ายหรือดาเมจเกินขาด',
    badgeText: 'OVERKILL!',
    isArenaWide: true,
  },
};

export const ATTACK_VFX_LIST: AttackVfxSpec[] = ATTACK_VFX_ORDER.map((id) => ATTACK_VFX_SPECS[id]);

// ==================== PER-CHARACTER PALETTES (ALL 31 RIDERS) ====================
// The 5 cinematic-ultimate Riders match their exact cutscene accentPrimary/accentSecondary.

export const RIDER_ATTACK_PALETTES: Record<string, AttackVfxPalette> = {
  // --- 5 CINEMATIC-ULTIMATE RIDERS (exact cutscene match) ---
  'PR-020': {
    // Ex-Aid (Action Gamer Lv.2): hot pink + cyan + neon green
    deep: '#9D174D',
    primary: '#EC4899',
    secondary: '#22D3EE',
    bright: '#F9A8D4',
    accent: '#4ADE80',
    core: '#FFFFFF',
  },
  'PR-020M': {
    // Hyper Muteki: radiant gold + magenta + sky cyan prismatic
    deep: '#B45309',
    primary: '#FACC15',
    secondary: '#EC4899',
    bright: '#FEF08A',
    accent: '#38BDF8',
    core: '#FFFFFF',
  },
  'PR-L01': {
    // Zeztz: crimson red + gold + teal visor
    deep: '#991B1B',
    primary: '#EF4444',
    secondary: '#FACC15',
    bright: '#FCA5A5',
    accent: '#2DD4BF',
    core: '#FFFFFF',
  },
  'PR-019': {
    // Build (RabbitTank): signature dual tank blue + rabbit red
    deep: '#1E3A8A',
    primary: '#2563EB',
    secondary: '#EF4444',
    bright: '#67E8F9',
    accent: '#F87171',
    core: '#FFFFFF',
  },
  'PR-005': {
    // OOO (TaToBa): signature tri-color Taka red / Tora gold / Batta green
    deep: '#991B1B',
    primary: '#EF4444',
    secondary: '#22C55E',
    bright: '#FACC15',
    accent: '#4ADE80',
    core: '#FFFFFF',
  },

  // --- HEISEI RIDERS ---
  'PR-001': {
    // Kuuga (Mighty)
    deep: '#7F1D1D',
    primary: '#DC2626',
    secondary: '#F59E0B',
    bright: '#FDE047',
    accent: '#FB923C',
    core: '#FFFFFF',
  },
  'PR-002': {
    // Agito (Ground)
    deep: '#92400E',
    primary: '#F59E0B',
    secondary: '#FDE047',
    bright: '#FEF9C3',
    accent: '#E2E8F0',
    core: '#FFFFFF',
  },
  'PR-015': {
    // Ryuki
    deep: '#7F1D1D',
    primary: '#DC2626',
    secondary: '#F97316',
    bright: '#FCA5A5',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-013': {
    // Faiz (Photon Blood crimson + gold visor)
    deep: '#991B1B',
    primary: '#EF4444',
    secondary: '#FACC15',
    bright: '#FCA5A5',
    accent: '#FDE047',
    core: '#FFFFFF',
  },
  'PR-006': {
    // Blade (Ace blue + thunder cyan/gold)
    deep: '#1E3A8A',
    primary: '#3B82F6',
    secondary: '#38BDF8',
    bright: '#BAE6FD',
    accent: '#FDE047',
    core: '#FFFFFF',
  },
  'PR-004': {
    // Hibiki (Oni violet + crimson flame)
    deep: '#4C1D95',
    primary: '#7C3AED',
    secondary: '#A855F7',
    bright: '#E879F9',
    accent: '#F43F5E',
    core: '#FFFFFF',
  },
  'PR-009': {
    // Kabuto (Clock Up electric blue + metallic crimson)
    deep: '#0C4A6E',
    primary: '#38BDF8',
    secondary: '#EF4444',
    bright: '#BAE6FD',
    accent: '#F87171',
    core: '#FFFFFF',
  },
  'PR-014': {
    // Den-O (Sword Form)
    deep: '#991B1B',
    primary: '#DC2626',
    secondary: '#F87171',
    bright: '#FECACA',
    accent: '#F8FAFC',
    core: '#FFFFFF',
  },
  'PR-007': {
    // Kiva (Crimson vampire + stained-glass gold)
    deep: '#7F1D1D',
    primary: '#EF4444',
    secondary: '#FACC15',
    bright: '#FCA5A5',
    accent: '#FDE047',
    core: '#FFFFFF',
  },
  'PR-011': {
    // Decade (Magenta + neo green visor)
    deep: '#831843',
    primary: '#DB2777',
    secondary: '#EC4899',
    bright: '#F9A8D4',
    accent: '#22C55E',
    core: '#FFFFFF',
  },
  'PR-016': {
    // W (Dual Cyclone green + Joker purple)
    deep: '#14532D',
    primary: '#16A34A',
    secondary: '#7E22CE',
    bright: '#86EFAC',
    accent: '#C084FC',
    core: '#FFFFFF',
  },
  'PR-010': {
    // Fourze (Cosmic sky cyan + thruster orange)
    deep: '#0C4A6E',
    primary: '#38BDF8',
    secondary: '#F97316',
    bright: '#7DD3FC',
    accent: '#FDE047',
    core: '#FFFFFF',
  },
  'PR-017': {
    // Wizard (Flame Style ruby red + silver ring)
    deep: '#991B1B',
    primary: '#EF4444',
    secondary: '#F97316',
    bright: '#FCA5A5',
    accent: '#E2E8F0',
    core: '#FFFFFF',
  },
  'PR-012': {
    // Gaim (Orange Arms + Sengoku navy blue)
    deep: '#9A3412',
    primary: '#F97316',
    secondary: '#2563EB',
    bright: '#FCD34D',
    accent: '#60A5FA',
    core: '#FFFFFF',
  },
  'PR-008': {
    // Drive (Type Speed crimson + shift gold)
    deep: '#881337',
    primary: '#DC2626',
    secondary: '#F43F5E',
    bright: '#FDA4AF',
    accent: '#FBBF24',
    core: '#FFFFFF',
  },
  'PR-018': {
    // Ghost (Ore Damashii ecto orange + gold)
    deep: '#9A3412',
    primary: '#EA580C',
    secondary: '#FACC15',
    bright: '#FDBA74',
    accent: '#FEF08A',
    core: '#FFFFFF',
  },
  'PR-003': {
    // Zi-O (Time magenta + chronos violet)
    deep: '#831843',
    primary: '#EC4899',
    secondary: '#7C3AED',
    bright: '#F472B6',
    accent: '#C084FC',
    core: '#FFFFFF',
  },

  // --- ORIGINAL / REIWA RIDERS ---
  'PR-M01': {
    // RID (Cyber gold + crimson system slash)
    deep: '#854D0E',
    primary: '#FACC15',
    secondary: '#E11D48',
    bright: '#FDE047',
    accent: '#FB7185',
    core: '#FFFFFF',
  },
  'PR-M02': {
    // Mao (Cristal): crimson prism + icy cyan
    deep: '#881337',
    primary: '#E11D48',
    secondary: '#38BDF8',
    bright: '#FB7185',
    accent: '#BAE6FD',
    core: '#FFFFFF',
  },
  'PR-R01': {
    // Zero-One (Rising Hopper neon lime + crimson eye)
    deep: '#3F6212',
    primary: '#A3E635',
    secondary: '#D9F99D',
    bright: '#ECFCCB',
    accent: '#EF4444',
    core: '#FFFFFF',
  },
  'PR-R02': {
    // Saber (Brave Dragon crimson + flame orange)
    deep: '#7F1D1D',
    primary: '#DC2626',
    secondary: '#F97316',
    bright: '#FACC15',
    accent: '#FDE047',
    core: '#FFFFFF',
  },
  'PR-R03': {
    // Revi (Rex magenta-pink + Vice cyan)
    deep: '#9D174D',
    primary: '#EC4899',
    secondary: '#22D3EE',
    bright: '#F472B6',
    accent: '#67E8F9',
    core: '#FFFFFF',
  },
  'PR-R04': {
    // Geats (MagnumBoost vermilion + pure white)
    deep: '#9A3412',
    primary: '#EA580C',
    secondary: '#F8FAFC',
    bright: '#FB923C',
    accent: '#EF4444',
    core: '#FFFFFF',
  },
  'PR-R05': {
    // Gotchard (SteamHopper chrome cyan + alchemical orange)
    deep: '#155E75',
    primary: '#06B6D4',
    secondary: '#F97316',
    bright: '#67E8F9',
    accent: '#FDBA74',
    core: '#FFFFFF',
  },
  'PR-R06': {
    // Gavv (PoppinGummy grape purple + gummy gold/pink)
    deep: '#581C87',
    primary: '#7E22CE',
    secondary: '#FACC15',
    bright: '#D8B4FE',
    accent: '#EC4899',
    core: '#FFFFFF',
  },
  'PR-R07': {
    // My-th (Chronicle cobalt blue + mythic gold)
    deep: '#1E3A8A',
    primary: '#2563EB',
    secondary: '#60A5FA',
    bright: '#BFDBFE',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
};

/** Enhanced FINAL-form signature palettes (all 21 Rider Forms + Ex-Aid fallback) */
export const RIDER_FINAL_ATTACK_PALETTES: Record<string, AttackVfxPalette> = {
  'PR-001': {
    // Kuuga Ultimate Form (obsidian crimson + golden flames)
    deep: '#450A0A',
    primary: '#FACC15',
    secondary: '#DC2626',
    bright: '#FEF08A',
    accent: '#EF4444',
    core: '#FFFFFF',
  },
  'PR-002': {
    // Agito Shining Form (radiant crimson-gold + silver light)
    deep: '#991B1B',
    primary: '#EF4444',
    secondary: '#FDE047',
    bright: '#F8FAFC',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-015': {
    // Ryuki Survive (blazing gold-crimson)
    deep: '#9A3412',
    primary: '#F97316',
    secondary: '#FACC15',
    bright: '#FEF08A',
    accent: '#DC2626',
    core: '#FFFFFF',
  },
  'PR-013': {
    // Faiz Blaster Form (overdrive crimson + silver-gold)
    deep: '#7F1D1D',
    primary: '#EF4444',
    secondary: '#E2E8F0',
    bright: '#FCA5A5',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-006': {
    // Blade King Form (royal gold + lightning blue)
    deep: '#854D0E',
    primary: '#FACC15',
    secondary: '#38BDF8',
    bright: '#FEF08A',
    accent: '#60A5FA',
    core: '#FFFFFF',
  },
  'PR-004': {
    // Armed Hibiki (crimson flame + purple oni)
    deep: '#7F1D1D',
    primary: '#EF4444',
    secondary: '#A855F7',
    bright: '#FCA5A5',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-009': {
    // Kabuto Hyper Form (Hyper Clock Up gold-cyan + crimson)
    deep: '#0C4A6E',
    primary: '#38BDF8',
    secondary: '#FACC15',
    bright: '#E0F2FE',
    accent: '#EF4444',
    core: '#FFFFFF',
  },
  'PR-014': {
    // Den-O Liner Form (royal crimson + gleaming white/gold)
    deep: '#991B1B',
    primary: '#EF4444',
    secondary: '#F8FAFC',
    bright: '#FECACA',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-007': {
    // Kiva Emperor Form (imperial gold + blood crimson)
    deep: '#854D0E',
    primary: '#FACC15',
    secondary: '#DC2626',
    bright: '#FEF08A',
    accent: '#EF4444',
    core: '#FFFFFF',
  },
  'PR-011': {
    // Decade Complete Form (bright magenta + prism silver/cyan)
    deep: '#831843',
    primary: '#EC4899',
    secondary: '#38BDF8',
    bright: '#FBCFE8',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-016': {
    // W CycloneJoker Xtreme (crystal white + emerald + violet)
    deep: '#155E75',
    primary: '#4ADE80',
    secondary: '#C084FC',
    bright: '#F0FDF4',
    accent: '#38BDF8',
    core: '#FFFFFF',
  },
  'PR-005': {
    // OOO PuToTyra Combo (exact cutscene: violet purple + ice sky)
    deep: '#581C87',
    primary: '#A855F7',
    secondary: '#38BDF8',
    bright: '#E9D5FF',
    accent: '#7DD3FC',
    core: '#FFFFFF',
  },
  'PR-010': {
    // Fourze Cosmic States (deep starlight azure + silver)
    deep: '#1E3A8A',
    primary: '#3B82F6',
    secondary: '#E0F2FE',
    bright: '#93C5FD',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-017': {
    // Wizard Infinity Style (diamond cyan + pure crystal)
    deep: '#0E7490',
    primary: '#38BDF8',
    secondary: '#E0F2FE',
    bright: '#CFFAFE',
    accent: '#A5F3FC',
    core: '#FFFFFF',
  },
  'PR-012': {
    // Gaim Kiwami Arms (divine white + prismatic gold/orange)
    deep: '#854D0E',
    primary: '#F8FAFC',
    secondary: '#FACC15',
    bright: '#FEF9C3',
    accent: '#F97316',
    core: '#FFFFFF',
  },
  'PR-008': {
    // Drive Type Tridoron (turbo crimson + racing white/gold)
    deep: '#7F1D1D',
    primary: '#EF4444',
    secondary: '#FACC15',
    bright: '#FCA5A5',
    accent: '#38BDF8',
    core: '#FFFFFF',
  },
  'PR-018': {
    // Ghost Mugen Damashii (iridescent cyan + pink + gold)
    deep: '#0E7490',
    primary: '#38BDF8',
    secondary: '#F472B6',
    bright: '#E0F2FE',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-019': {
    // Build Genius Form (exact cutscene: full-bottle cyan + pink + gold)
    deep: '#0E7490',
    primary: '#22D3EE',
    secondary: '#F472B6',
    bright: '#A5F3FC',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-003': {
    // Grand Zi-O (sovereign gold + magenta)
    deep: '#854D0E',
    primary: '#FACC15',
    secondary: '#EC4899',
    bright: '#FEF08A',
    accent: '#FDE047',
    core: '#FFFFFF',
  },
  'PR-L01': {
    // Zeztz Over-Vanish (exact cutscene: phantom teal + crimson + gold)
    deep: '#0F766E',
    primary: '#2DD4BF',
    secondary: '#EF4444',
    bright: '#99F6E4',
    accent: '#FACC15',
    core: '#FFFFFF',
  },
  'PR-020': {
    // Ex-Aid fallback if ever triggered in FINAL mode (Hyper Muteki gold)
    deep: '#B45309',
    primary: '#FACC15',
    secondary: '#EC4899',
    bright: '#FEF08A',
    accent: '#38BDF8',
    core: '#FFFFFF',
  },
};

export const ELEMENT_ATTACK_PALETTES: Record<ElementType, AttackVfxPalette> = {
  Fire: {
    deep: '#7F1D1D',
    primary: '#EF4444',
    secondary: '#F97316',
    bright: '#FDE047',
    accent: '#FB923C',
    core: '#FFFFFF',
  },
  Wind: {
    deep: '#065F46',
    primary: '#10B981',
    secondary: '#4ADE80',
    bright: '#BBF7D0',
    accent: '#6EE7B7',
    core: '#FFFFFF',
  },
  Psychic: {
    deep: '#4A044E',
    primary: '#C026D3',
    secondary: '#E879F9',
    bright: '#FAE8FF',
    accent: '#F0ABFC',
    core: '#FFFFFF',
  },
  Water: {
    deep: '#0C4A6E',
    primary: '#0EA5E9',
    secondary: '#22D3EE',
    bright: '#BAE6FD',
    accent: '#67E8F9',
    core: '#FFFFFF',
  },
  Shadow: {
    deep: '#4C1D95',
    primary: '#9333EA',
    secondary: '#EC4899',
    bright: '#E9D5FF',
    accent: '#C084FC',
    core: '#FFFFFF',
  },
  Earth: {
    deep: '#78350F',
    primary: '#D97706',
    secondary: '#F59E0B',
    bright: '#FDE68A',
    accent: '#FBBF24',
    core: '#FFFFFF',
  },
  Light: {
    deep: '#854D0E',
    primary: '#FACC15',
    secondary: '#FDE047',
    bright: '#FEF9C3',
    accent: '#38BDF8',
    core: '#FFFFFF',
  },
  Lightning: {
    deep: '#1E3A8A',
    primary: '#38BDF8',
    secondary: '#FACC15',
    bright: '#E0F2FE',
    accent: '#FDE047',
    core: '#FFFFFF',
  },
};

export function resolveRiderAttackPalette(
  charDef?: CharacterDefinition | null,
  formMode: RiderFormMode = 'BASE',
  enemyElement?: ElementType
): AttackVfxPalette {
  if (charDef) {
    if (formMode === 'FINAL' && RIDER_FINAL_ATTACK_PALETTES[charDef.id]) {
      return RIDER_FINAL_ATTACK_PALETTES[charDef.id];
    }
    if (RIDER_ATTACK_PALETTES[charDef.id]) {
      return RIDER_ATTACK_PALETTES[charDef.id];
    }
    if (charDef.palette?.aura && charDef.palette?.armorPrimary) {
      return {
        deep: charDef.palette.armorDark || '#1E293B',
        primary: charDef.palette.aura,
        secondary: charDef.palette.armorPrimary,
        bright: charDef.palette.trim || '#F8FAFC',
        accent: charDef.palette.visor || charDef.palette.aura,
        core: '#FFFFFF',
      };
    }
    return ELEMENT_ATTACK_PALETTES[charDef.element] || ELEMENT_ATTACK_PALETTES.Fire;
  }
  if (enemyElement && ELEMENT_ATTACK_PALETTES[enemyElement]) {
    return ELEMENT_ATTACK_PALETTES[enemyElement];
  }
  return ELEMENT_ATTACK_PALETTES.Shadow;
}

export function resolveAttackPalette(
  type: AttackVfxType,
  charDef?: CharacterDefinition | null,
  formMode: RiderFormMode = 'BASE',
  mode: AttackColorMode = 'RIDER',
  enemyElement?: ElementType
): AttackVfxPalette {
  if (mode === 'CONCEPT') {
    return ATTACK_VFX_SPECS[type].defaultPalette;
  }
  return resolveRiderAttackPalette(charDef, formMode, enemyElement);
}

export function isCinematicRider(charId?: string | null): boolean {
  return Boolean(charId && CINEMATIC_RIDER_IDS.has(charId));
}

// ==================== AUTO-CLASSIFICATION FOR BATTLE ====================

const RANGED_KEYWORDS = /\b(shot|buster|bolt|magnum|beam|laser|cannon|arrow|bullet|snipe|blaster|alchemy)\b/i;
const KICK_MELEE_KEYWORDS = /\b(kick|punch|bash|jab|smash|stamp|stamping|vortex|extreme|drive|claw|bite|fist|charge)\b/i;
const DEBUFF_KEYWORDS = /\b(analyze|acceleration|override|eclipse|veil|break|curse|seal|dispel|freeze)\b/i;

export function classifyAttackVfxType(params: {
  actionType: 'BASIC' | 'ACTIVE' | 'ULTIMATE';
  skill?: SkillDefinition | null;
  skillName?: string;
  target?: SkillDefinition['target'];
  charDef?: CharacterDefinition | null;
}): AttackVfxType {
  const { actionType, skill, skillName, target } = params;
  const name = skill?.name || skillName || '';
  const tgt = skill?.target || target || 'SINGLE_ENEMY';
  const mult = skill?.multiplier ?? 1;
  const hits = skill?.hits ?? 1;
  const followUp = skill?.followUpMult ?? 0;
  const apCost = skill?.apDelta && skill.apDelta < 0 ? Math.abs(skill.apDelta) : 0;

  if (actionType === 'ULTIMATE') {
    if (tgt === 'SINGLE_ENEMY' && KICK_MELEE_KEYWORDS.test(name)) {
      return 'RIDER_KICK_MELEE';
    }
    return 'ULTIMATE_ATTACK';
  }

  if (actionType === 'ACTIVE') {
    const isDebuffOnly =
      mult <= 0 &&
      (tgt === 'SINGLE_ENEMY' ||
        tgt === 'ALL_ENEMIES' ||
        Boolean(
          skill?.enemyDefDownPct ||
            skill?.enemySpdDownPct ||
            skill?.enemyAtkDownPct ||
            skill?.silenceTurns ||
            skill?.dispelEnemyBuffs
        ));
    if (isDebuffOnly || (DEBUFF_KEYWORDS.test(name) && mult < 1.2)) {
      return 'DEBUFF_SUPPORT_ATTACK';
    }
    if (tgt === 'ALL_ENEMIES') {
      return 'AREA_ATTACK';
    }
    if (hits > 1 || followUp > 0) {
      return 'COMBO_ATTACK';
    }
    if (RANGED_KEYWORDS.test(name)) {
      return 'RANGED_ATTACK';
    }
    if (apCost >= 2) {
      return 'SPECIAL_ATTACK';
    }
    if (KICK_MELEE_KEYWORDS.test(name)) {
      return 'RIDER_KICK_MELEE';
    }
    return 'SKILL_ATTACK';
  }

  // BASIC
  if (hits > 1 || followUp > 0) {
    return 'COMBO_ATTACK';
  }
  if (RANGED_KEYWORDS.test(name)) {
    return 'RANGED_ATTACK';
  }
  if (KICK_MELEE_KEYWORDS.test(name)) {
    return 'RIDER_KICK_MELEE';
  }
  return 'NORMAL_ATTACK';
}

export function resolveImpactAttackVfxType(
  baseType: AttackVfxType,
  opts: {
    isCrit?: boolean;
    isKill?: boolean;
    isOverkill?: boolean;
    isLastEnemy?: boolean;
  }
): AttackVfxType {
  if (opts.isKill && (opts.isOverkill || opts.isLastEnemy)) {
    return 'FINISHER_OVERKILL';
  }
  if (opts.isCrit) {
    return 'CRITICAL_HIT';
  }
  return baseType;
}

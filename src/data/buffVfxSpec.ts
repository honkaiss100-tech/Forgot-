import { BuffIconId, resolveRiderBuffProfile } from './buffSystem';
import type { CharacterDefinition, RiderFormMode, SkillDefinition } from '../types/game';

export type BuffVfxPhase = 'ACTIVATION' | 'LOOP' | 'EXPIRATION';
export type BuffVfxLayer = 'BACK' | 'FRONT';

/**
 * Standard 64x64 pixel-art frame cell.
 * Sprite sheet layout (3 rows x 8 columns = 512x192 at 1x, 1024x384 at 2x / 128px):
 *   Row 0: Activation (4 frames)
 *   Row 1: Loop       (8 frames, seamless)
 *   Row 2: Expiration (4 frames, pixel dissolve)
 */
export const BUFF_VFX_FRAME_SIZE = 64;
export const BUFF_VFX_COLS = 8;
export const BUFF_VFX_ROWS = 3;

export const BUFF_VFX_PHASE_ROW: Record<BuffVfxPhase, number> = {
  ACTIVATION: 0,
  LOOP: 1,
  EXPIRATION: 2,
};

export const BUFF_VFX_FRAME_COUNTS: Record<BuffVfxPhase, number> = {
  ACTIVATION: 4,
  LOOP: 8,
  EXPIRATION: 4,
};

export const BUFF_VFX_TOTAL_FRAMES = 16;

export const BUFF_VFX_CONCEPT_SHEET_PATH =
  '/assets/aistudio/C2F08DE1-B8CF-4F40-AB6F-3BB4216588B8_49b3031c.png';

export interface BuffVfxPalette {
  deep: string;
  mid: string;
  bright: string;
  core: string;
  accent: string;
}

export interface BuffVfxSpec {
  id: BuffIconId;
  palette: BuffVfxPalette;
  fps: number;
  tagLabel?: string;
  shapeSummaryTh: string;
  activationDescTh: string;
  loopDescTh: string;
  expirationDescTh: string;
  /** True for one-shot cleanse/restore buffs that play burst -> dissolve immediately */
  isInstant?: boolean;
}

export const BUFF_VFX_SPECS: Record<BuffIconId, BuffVfxSpec> = {
  // ==================== 1. STAT BUFF ====================
  ATK_UP: {
    id: 'ATK_UP',
    palette: { deep: '#991B1B', mid: '#EF4444', bright: '#FCA5A5', core: '#FFFFFF', accent: '#F97316' },
    fps: 11,
    tagLabel: 'ATK ↑',
    shapeSummaryTh: 'คลื่นเสี้ยวสีแดงเพลิงพร้อมลูกศรพลังพุ่งขึ้นรอบตัวและสะเก็ดไฟ',
    activationDescTh: 'ระเบิดคลื่นสีแดงและประกายไฟออกจากแกนกลางพร้อมวงแหวนพื้น',
    loopDescTh: 'วงเสี้ยวสีแดงโอบรอบตัวสลับลูกศรชี้ขึ้นลอยต่อเนื่องพร้อมเถ้าไฟ',
    expirationDescTh: 'เสี้ยวพลังและลูกศรแตกตัวเป็นเม็ดพิกเซลสีแดง-ส้มลอยจางหาย',
  },
  SPEED_UP: {
    id: 'SPEED_UP',
    palette: { deep: '#0369A1', mid: '#0EA5E9', bright: '#7DD3FC', core: '#FFFFFF', accent: '#38BDF8' },
    fps: 13,
    tagLabel: 'SPD ↑',
    shapeSummaryTh: 'เส้นลมความเร็วแนวนอนสีฟ้าไฟฟ้าและหัวลูกศรพุ่งเฉียง',
    activationDescTh: 'แฟลชคลื่นลมฟ้าพุ่งฉีกไปด้านข้างอย่างรวดเร็วแบบ Clock Up',
    loopDescTh: 'เส้นสปีดไลน์และลูกศรสีฟ้าพัดผ่านรอบตัวละครพร้อมประกายดาว',
    expirationDescTh: 'เส้นลมแตกออกเป็นละอองพิกเซลฟ้าปลิวหายไปตามแนวขวาง',
  },
  DEF_UP: {
    id: 'DEF_UP',
    palette: { deep: '#1D4ED8', mid: '#3B82F6', bright: '#93C5FD', core: '#FFFFFF', accent: '#38BDF8' },
    fps: 10,
    tagLabel: 'DEF ↑',
    shapeSummaryTh: 'โดมเกราะรังผึ้งสีน้ำเงิน-ฟ้าพร้อมเครื่องหมายบวกเสริมแกร่ง',
    activationDescTh: 'ประกอบโดมเกราะหกเหลี่ยมขยายออกจากพื้นครอบตัวละคร',
    loopDescTh: 'เกราะสีน้ำเงินส่องแสงเต้นเป็นจังหวะพร้อมเครื่องหมาย + ลอยขึ้นข้างตัว',
    expirationDescTh: 'แผ่นหกเหลี่ยมและขอบโดมแตกสลายเป็นเศษพิกเซลฟ้าจางหาย',
  },
  CRIT_UP: {
    id: 'CRIT_UP',
    palette: { deep: '#B45309', mid: '#F59E0B', bright: '#FDE047', core: '#FFFFFF', accent: '#FEF08A' },
    fps: 11,
    tagLabel: 'Crit Rate ↑',
    shapeSummaryTh: 'วงแหวนเล็งเป้าสีทองหมุนรอบเอวพร้อมประกายดาว 4 แฉกคมชัด',
    activationDescTh: 'ล็อกศูนย์เล็งสีทองหดเข้าจุดศูนย์กลางแล้วส่องแฟลชกากบาท',
    loopDescTh: 'วงแหวนทองหมุนเอียงรอบตัวพร้อมดาว 4 แฉกกระพริบสว่างรอบขอบ',
    expirationDescTh: 'วงเล็งและประกายดาวแตกตัวเป็นผงทองพิกเซลปลิวหาย',
  },
  RIDER_POWER_UP: {
    id: 'RIDER_POWER_UP',
    palette: { deep: '#C2410C', mid: '#F97316', bright: '#FACC15', core: '#FEF9C3', accent: '#EF4444' },
    fps: 12,
    tagLabel: 'Power ↑',
    shapeSummaryTh: 'เปลวเพลิงสีส้ม-ทองโหมลุกพุ่งขึ้นรอบตัวละครพร้อมสะเก็ดไฟ',
    activationDescTh: 'ปะทุเสาไฟสีส้มทองพุ่งขึ้นจากพื้นพร้อมประกายความร้อน',
    loopDescTh: 'เปลวไฟพิกเซลลุกพลิ้วรอบตัวซ้าย-ขวาอย่างต่อเนื่องพร้อมลูกไฟลอย',
    expirationDescTh: 'เปลวไฟแตกเป็นประกายพิกเซลสีส้มเหลืองลอยขึ้นบนและดับลง',
  },

  // ==================== 2. AURA ====================
  RIDER_FIELD: {
    id: 'RIDER_FIELD',
    palette: { deep: '#9D174D', mid: '#EC4899', bright: '#F9A8D4', core: '#FFFFFF', accent: '#F43F5E' },
    fps: 10,
    shapeSummaryTh: 'วงเวทเขตแดนสีชมพู-บานเย็นใต้เท้าพร้อมแผ่นอักขระพิกเซลลอยขึ้น',
    activationDescTh: 'กางวงแหวนเขตแดนสีชมพูสว่างวาบออกรอบพื้นสนาม',
    loopDescTh: 'วงแสงซ้อนใต้เท้าหมุนช้า ๆ พร้อมแผ่นรูนพิกเซลและลำแสงลอยรอบตัว',
    expirationDescTh: 'วงแหวนและแผ่นอักขระค่อย ๆ แตกเป็นจุดพิกเซลชมพูจางหาย',
  },
  DEFENSIVE_WARD: {
    id: 'DEFENSIVE_WARD',
    palette: { deep: '#1E40AF', mid: '#2563EB', bright: '#60A5FA', core: '#E0F2FE', accent: '#38BDF8' },
    fps: 10,
    shapeSummaryTh: 'กรงปริซึมหกเหลี่ยมเรืองแสงสีน้ำเงินเข้มพร้อมหกเหลี่ยมจิ๋วลอยรอบ',
    activationDescTh: 'ฉายโครงปริซึมหกเหลี่ยมขึ้นมาจากฐานแสงสีฟ้า',
    loopDescTh: 'กรงพลังหกเหลี่ยมหมุนเบา ๆ รอบตัวพร้อมหกเหลี่ยมเล็กโคจรซ้าย-ขวา',
    expirationDescTh: 'เส้นขอบปริซึมแตกเป็นชิ้นพิกเซลน้ำเงินฟ้ากระจัดกระจาย',
  },
  ACCEL_AURA: {
    id: 'ACCEL_AURA',
    palette: { deep: '#15803D', mid: '#22C55E', bright: '#86EFAC', core: '#F0FDF4', accent: '#4ADE80' },
    fps: 12,
    shapeSummaryTh: 'พายุลมหมุนสีเขียวมรกตพันขึ้นจากพื้นพร้อมลูกศรเร่งความเร็ว',
    activationDescTh: 'กวาดวงลมสีเขียวหมุนวนขึ้นรอบตัวละครอย่างฉับไว',
    loopDescTh: 'เกลียวลมสีเขียวม้วนตัวรอบเท้าและลูกศรคู่พุ่งขึ้นตลอดเวลา',
    expirationDescTh: 'เกลียวลมคลายตัวแตกเป็นเกล็ดพิกเซลเขียวปลิวออกไปรอบด้าน',
  },
  BLAZE_AURA: {
    id: 'BLAZE_AURA',
    palette: { deep: '#991B1B', mid: '#EF4444', bright: '#FB923C', core: '#FEF08A', accent: '#FACC15' },
    fps: 12,
    shapeSummaryTh: 'ริ้วไฟคู่สีแดง-ส้ม-เหลืองหมุนวนโอบรอบร่างและวงไฟใต้เท้า',
    activationDescTh: 'จุดระเบิดวงแหวนไฟที่พื้นพร้อมเปลวไฟพุ่งโอบรอบตัว',
    loopDescTh: 'ริ้วเพลิงคู่หมุนโค้งคล้ายพายุไฟรอบตัวพร้อมสะเก็ดทองพุ่งขึ้น',
    expirationDescTh: 'ริ้วไฟแตกเป็นเถ้าพิกเซลสีแดงทองปลิวขึ้นฟ้าแล้วจางลง',
  },
  RECOVERY_AURA: {
    id: 'RECOVERY_AURA',
    palette: { deep: '#166534', mid: '#22C55E', bright: '#86EFAC', core: '#FFFFFF', accent: '#4ADE80' },
    fps: 10,
    shapeSummaryTh: 'วงลมอ่อนสีเขียวสดพร้อมเครื่องหมายบวกฮีลขนาดใหญ่ลอยรอบตัว',
    activationDescTh: 'แผ่คลื่นแสงสีเขียวนุ่มนวลออกรอบพื้นที่พร้อมประกายบวก',
    loopDescTh: 'สายลมเขียวหมุนวนใต้เท้าพร้อมเครื่องหมาย + หลายขนาดลอยขึ้นอย่างสงบ',
    expirationDescTh: 'คลื่นลมและเครื่องหมายบวกแตกเป็นละอองพิกเซลเขียวอ่อนหายไป',
  },

  // ==================== 3. REGEN / HoT ====================
  HP_REGEN: {
    id: 'HP_REGEN',
    palette: { deep: '#15803D', mid: '#22C55E', bright: '#86EFAC', core: '#FFFFFF', accent: '#4ADE80' },
    fps: 10,
    shapeSummaryTh: 'หัวใจพิกเซลและเครื่องหมายบวกสีเขียวลอยขึ้นรอบตัวละคร',
    activationDescTh: 'กระจายละอองสีเขียวและหัวใจพิกเซลจากแกนกลาง',
    loopDescTh: 'หัวใจสีเขียวสดและเครื่องหมาย + ค่อย ๆ ลอยขึ้นสลับกันพร้อมแสงนุ่ม',
    expirationDescTh: 'หัวใจและเครื่องหมายบวกแตกเป็นจุดพิกเซลเขียวจางหายขึ้นด้านบน',
  },
  ENERGY_REGEN: {
    id: 'ENERGY_REGEN',
    palette: { deep: '#0369A1', mid: '#0EA5E9', bright: '#7DD3FC', core: '#FFFFFF', accent: '#38BDF8' },
    fps: 11,
    shapeSummaryTh: 'ทรงกลมพลังงานสีฟ้าโปร่งพร้อมหยดพลังและเครื่องหมาย + โคจร',
    activationDescTh: 'รวมคลื่นพลังงานสีฟ้าเข้าสู่ทรงกลมเรืองแสงรอบตัว',
    loopDescTh: 'ลูกแก้วพลังสีฟ้าและเครื่องหมาย + โคจรรอบวงพลังงานอย่างต่อเนื่อง',
    expirationDescTh: 'ลูกแก้วพลังและม่านแสงแตกเป็นละอองพิกเซลฟ้ากระจายหายไป',
  },
  NANO_REPAIR: {
    id: 'NANO_REPAIR',
    palette: { deep: '#0F766E', mid: '#14B8A6', bright: '#5EEAD4', core: '#FFFFFF', accent: '#4ADE80' },
    fps: 11,
    shapeSummaryTh: 'เครื่องหมาย + สีเขียวมิ้นต์และบล็อกนาโนดิจิทัลสแกนซ่อมแซม',
    activationDescTh: 'ปล่อยฝูงบล็อกนาโนและเส้นสแกนสีมิ้นต์ล้อมรอบตัวละคร',
    loopDescTh: 'เม็ดพิกเซลนาโนและเครื่องหมายบวกลอยสแกนซ่อมเกราะรอบตัว',
    expirationDescTh: 'กลุ่มนาโนพิกเซลแตกกระเจิงเป็นจุดแสงสีมิ้นต์แล้วดับลง',
  },
  VITALITY_SURGE: {
    id: 'VITALITY_SURGE',
    palette: { deep: '#15803D', mid: '#22C55E', bright: '#86EFAC', core: '#FFFFFF', accent: '#4ADE80' },
    fps: 12,
    shapeSummaryTh: 'เส้นคลื่นหัวใจ ECG สีเขียวเรืองแสงพาดผ่านรอบแกนพลัง',
    activationDescTh: 'กระตุ้นชีพจรแสงสีเขียวพร้อมเส้น ECG พุ่งขีดจากซ้ายไปขวา',
    loopDescTh: 'คลื่นชีพจร ECG วิ่งเป็นจังหวะผ่านกลางตัวพร้อมรัศมีเขียวเต้นเบา ๆ',
    expirationDescTh: 'เส้นคลื่นชีพจรแตกเป็นจุดพิกเซลสีเขียวอ่อนแล้วเลือนหาย',
  },
  FULL_RECOVERY: {
    id: 'FULL_RECOVERY',
    palette: { deep: '#0284C7', mid: '#38BDF8', bright: '#BAE6FD', core: '#FFFFFF', accent: '#7DD3FC' },
    fps: 11,
    shapeSummaryTh: 'ทรงกลมแสงสีฟ้า-ขาวบริสุทธิ์พร้อมริบบิ้นแสงและดาว 4 แฉก',
    activationDescTh: 'ระเบิดแสงสีฟ้าขาวบริสุทธิ์ชะล้างความเหนื่อยล้าทั้งร่าง',
    loopDescTh: 'ม่านแสงคริสตัลและริบบิ้นสีฟ้าหมุนโอบพร้อมดาวสีขาวระยิบระยับ',
    expirationDescTh: 'แสงคริสตัลแตกตัวเป็นประกายพิกเซลขาวฟ้าลอยหายอย่างนุ่มนวล',
    isInstant: true,
  },

  // ==================== 4. SHIELD / BARRIER ====================
  RIDER_SHIELD: {
    id: 'RIDER_SHIELD',
    palette: { deep: '#0369A1', mid: '#0EA5E9', bright: '#7DD3FC', core: '#E0F2FE', accent: '#38BDF8' },
    fps: 10,
    shapeSummaryTh: 'โดมพลังงานลายหกเหลี่ยมสีฟ้า-น้ำเงินคลุมเต็มร่าง',
    activationDescTh: 'คลี่ม่านพลังงานลายรังผึ้งหกเหลี่ยมห่อหุ้มรอบตัวละคร',
    loopDescTh: 'โดมเกราะหกเหลี่ยมส่องสว่างพร้อมริ้วพลังงานพริ้วขึ้นจากขอบล่าง',
    expirationDescTh: 'ลายรังผึ้งแตกสลายเป็นเกล็ดพิกเซลสีฟ้ากระเด็นออกรอบด้าน',
  },
  ENERGY_BARRIER: {
    id: 'ENERGY_BARRIER',
    palette: { deep: '#1D4ED8', mid: '#3B82F6', bright: '#93C5FD', core: '#FFFFFF', accent: '#60A5FA' },
    fps: 11,
    shapeSummaryTh: 'ม่านเสาแสงทรงกระบอกสีน้ำเงิน-ฟ้าตั้งตรงรอบตัวละคร',
    activationDescTh: 'ยิงลำแสงแนวตั้งขึ้นจากฐานวงกลมสร้างกำแพงทรงกระบอก',
    loopDescTh: 'เสาแสงซ้าย-ขวาและม่านพลังตั้งตรงเปล่งประกายพร้อมเกล็ดแสงลอย',
    expirationDescTh: 'เสาแสงแตกเป็นเส้นพิกเซลสีน้ำเงินปลิวขึ้นบนและจางหาย',
  },
  RIDER_AEGIS: {
    id: 'RIDER_AEGIS',
    palette: { deep: '#B45309', mid: '#F59E0B', bright: '#FDE047', core: '#FFFFFF', accent: '#FEF08A' },
    fps: 10,
    shapeSummaryTh: 'ปีกเทวทูตพิกเซลสีทองกางสง่าด้านหลังพร้อมวงแสงและดาวประกาย',
    activationDescTh: 'กางปีกสีทองอร่ามออกเต็มที่พร้อมคลื่นแสงศักดิ์สิทธิ์',
    loopDescTh: 'ปีกทองขยับพริ้วอย่างสง่าเหนือวงแหวนพื้นพร้อมประกายดาวระยิบ',
    expirationDescTh: 'ขนนกสีทองแตกเป็นเกล็ดพิกเซลทองคำลอยละล่องหายไป',
  },
  CYBER_BUBBLE: {
    id: 'CYBER_BUBBLE',
    palette: { deep: '#0E7490', mid: '#06B6D4', bright: '#67E8F9', core: '#FFFFFF', accent: '#38BDF8' },
    fps: 10,
    shapeSummaryTh: 'ฟองอากาศไซเบอร์สีฟ้าใสมีเงาสะท้อนพร้อมฟองจิ๋วลอยรอบ',
    activationDescTh: 'เป่าฟองไซเบอร์ใสขยายคลุมตัวละครอย่างรวดเร็ว',
    loopDescTh: 'ฟองแก้วสีฟ้าเด้งเบา ๆ พร้อมฟองเล็กโคจรและแสงสะท้อนวาววับ',
    expirationDescTh: 'ฟองไซเบอร์แตกโพล๊ะเป็นหยดพิกเซลสีฟ้าขาวกระจายออก',
  },
  GAUGE_GUARD: {
    id: 'GAUGE_GUARD',
    palette: { deep: '#B45309', mid: '#F59E0B', bright: '#FDE047', core: '#FEF9C3', accent: '#FB923C' },
    fps: 11,
    shapeSummaryTh: 'วงหน้าปัดเกจสีทองพร้อมขีดสเกลและเข็มวัดพลังงานหมุนรอบ',
    activationDescTh: 'ฉายหน้าปัดเกจสีทองและสเกลรอบตัวพร้อมเข็มดีดขึ้น',
    loopDescTh: 'วงแหวนเกจพร้อมขีดสเกลหมุนสลับเข็มพลังงานและสะเก็ดส้มทอง',
    expirationDescTh: 'หน้าปัดและขีดสเกลแตกเป็นเม็ดพิกเซลสีทองส้มจางหาย',
  },

  // ==================== 5. CLEANSE / IMMUNITY ====================
  PURIFY_RESET: {
    id: 'PURIFY_RESET',
    palette: { deep: '#6D28D9', mid: '#8B5CF6', bright: '#C4B5FD', core: '#FFFFFF', accent: '#D946EF' },
    fps: 12,
    shapeSummaryTh: 'วงแหวนสีม่วงพร้อมหน้าปัดนาฬิกาจิ๋วและลูกศรหมุนย้อนเวลา',
    activationDescTh: 'แฟลชคลื่นสีม่วงสว่างวาบรีเซ็ตเวลาล้างสถานะผิดปกติ',
    loopDescTh: 'วงพลังสีม่วงหมุนย้อนกลับพร้อมนาฬิกาพิกเซลและดาวประกาย',
    expirationDescTh: 'วงแสงและนาฬิกาแตกเป็นละอองพิกเซลสีม่วง-ขาวหายไป',
    isInstant: true,
  },
  DEBUFF_IMMUNITY: {
    id: 'DEBUFF_IMMUNITY',
    palette: { deep: '#B45309', mid: '#D97706', bright: '#FCD34D', core: '#FEF9C3', accent: '#F59E0B' },
    fps: 10,
    shapeSummaryTh: 'โดมหกเหลี่ยมสีทองอำพันหนาแน่นพร้อมหกเหลี่ยมป้องกันและดาว',
    activationDescTh: 'ปิดผนึกโดมสีทองอำพันครอบตัวละครเพื่อกันดีบัฟทุกชนิด',
    loopDescTh: 'โดมทองเรืองแสงมั่นคงพร้อมชิ้นหกเหลี่ยมลอยคุ้มกันรอบขอบ',
    expirationDescTh: 'ผนึกทองคลายตัวแตกเป็นเศษพิกเซลสีอำพันลอยหาย',
  },
  CURE_STATUS: {
    id: 'CURE_STATUS',
    palette: { deep: '#15803D', mid: '#22C55E', bright: '#86EFAC', core: '#FFFFFF', accent: '#4ADE80' },
    fps: 11,
    shapeSummaryTh: 'เกลียวละอองสีเขียวบริสุทธิ์และลูกศรชี้ขึ้นชะล้างพิษ',
    activationDescTh: 'พุ่งคลื่นสีเขียวสว่างขึ้นจากพื้นปัดเป่าสถานะผิดปกติ',
    loopDescTh: 'ริ้วแสงเขียวโอบขึ้นรอบตัวพร้อมลูกศรสดใสและจุดแสงชำระล้าง',
    expirationDescTh: 'ริ้วแสงแตกตัวเป็นเกล็ดพิกเซลสีเขียวอ่อนปลิวขึ้นบน',
    isInstant: true,
  },
  ANTI_HACK: {
    id: 'ANTI_HACK',
    palette: { deep: '#581C87', mid: '#9333EA', bright: '#D8B4FE', core: '#FFFFFF', accent: '#C084FC' },
    fps: 11,
    shapeSummaryTh: 'ไฟร์วอลล์กลิตช์สีม่วงพร้อมสัญลักษณ์กากบาทห้าม ⊗ ป้องกันเวท/แฮ็ก',
    activationDescTh: 'กางม่านพิกเซลกลิตช์สีม่วงและสัญลักษณ์บล็อก ⊗ ทันที',
    loopDescTh: 'บล็อกข้อมูลดิจิทัลสีม่วงลอยกระพริบพร้อมตราบล็อก ⊗ ป้องกันรอบตัว',
    expirationDescTh: 'ม่านกลิตช์แตกเป็นเม็ดพิกเซลสีม่วงสลับขาวจางหาย',
  },
  SYSTEM_RESTORE: {
    id: 'SYSTEM_RESTORE',
    palette: { deep: '#0369A1', mid: '#0EA5E9', bright: '#7DD3FC', core: '#FFFFFF', accent: '#38BDF8' },
    fps: 11,
    shapeSummaryTh: 'วงรีสโตร์สีฟ้าซ้อนชั้นพร้อมหน้าต่างข้อมูลพิกเซลและดาวประกาย',
    activationDescTh: 'เปิดวงแหวนฟื้นฟูระบบสีฟ้าพร้อมแผ่นข้อมูลเด้งขึ้นรอบตัว',
    loopDescTh: 'วงแสงฟ้าหมุนเรียบพร้อมแผ่นไฟล์พิกเซลและประกายบวกลอยขึ้น',
    expirationDescTh: 'แผ่นข้อมูลและวงแสงแตกเป็นจุดพิกเซลสีฟ้าขาวหายไป',
    isInstant: true,
  },

  // ==================== 6. PASSIVE BUFF ====================
  FINAL_FORM_REVIVE: {
    id: 'FINAL_FORM_REVIVE',
    palette: { deep: '#D97706', mid: '#F59E0B', bright: '#FEF08A', core: '#FFFFFF', accent: '#FACC15' },
    fps: 10,
    shapeSummaryTh: 'ปีกฟีนิกซ์สีทองขาวสยายกว้างพร้อมวงแหวนศักดิ์สิทธิ์เหนือศีรษะ',
    activationDescTh: 'ระเบิดแสงฟีนิกซ์ทองคำสยายปีกกว้างและจุดวงแหวนเหนือหัว',
    loopDescTh: 'ปีกทองส่องสว่างกระพือช้า ๆ คู่กับวงแหวน Halo ลอยเหนือศีรษะ',
    expirationDescTh: 'ปีกและวงแหวนแตกเป็นขนพิกเซลสีทองขาวระยิบระยับหายไป',
  },
  RIDER_COUNTER: {
    id: 'RIDER_COUNTER',
    palette: { deep: '#991B1B', mid: '#EF4444', bright: '#FCA5A5', core: '#FFFFFF', accent: '#F97316' },
    fps: 13,
    shapeSummaryTh: 'คมเสี้ยวโค้งสีแดงเพลิงคมกริบหมุนเตรียมสวนกลับรอบตัว',
    activationDescTh: 'ตวัดวงดาบสีแดงสว่างวาบ 360 องศาตั้งท่าเคาน์เตอร์',
    loopDescTh: 'เสี้ยวคมสีแดงเพลิงหมุนวนเร็วรอบตัวละครพร้อมประกายคมดาบ',
    expirationDescTh: 'คมเสี้ยวแตกกระจายเป็นสะเก็ดพิกเซลสีแดงขาวแล้วดับลง',
  },
  TACTICAL_MASTERY: {
    id: 'TACTICAL_MASTERY',
    palette: { deep: '#0E7490', mid: '#06B6D4', bright: '#67E8F9', core: '#ECFEFF', accent: '#FACC15' },
    fps: 10,
    shapeSummaryTh: 'เรดาร์วงกลมสีฟ้า-ไซแอนพร้อมเส้นกวาดและกรอบล็อกเป้าหมาย 4 มุม',
    activationDescTh: 'เปิดจอเรดาร์ยุทธวิธีและล็อกมุมกรอบสีไซแอนรอบร่าง',
    loopDescTh: 'เส้นเรดาร์หมุนกวาดต่อเนื่องพร้อมจุดตรวจจับสีทองกระพริบ',
    expirationDescTh: 'เส้นเรดาร์และกรอบมุมแตกเป็นเม็ดพิกเซลสีไซแอนหายไป',
  },
  RIDER_LUCK: {
    id: 'RIDER_LUCK',
    palette: { deep: '#B45309', mid: '#F59E0B', bright: '#FDE047', core: '#FFFFFF', accent: '#FACC15' },
    fps: 11,
    shapeSummaryTh: 'เหรียญทองพิกเซลหมุนวิบวับพร้อมลูกศรทองชี้ขึ้นและประกายดาว',
    activationDescTh: 'โปรยเหรียญทองและประกายดาวโชคลาภกระจายรอบตัว',
    loopDescTh: 'เหรียญทองคำหมุนพลิกไปมารอบร่างคู่กับลูกศรทองพุ่งขึ้น',
    expirationDescTh: 'เหรียญและประกายดาวแตกเป็นผงพิกเซลทองคำลอยหาย',
  },
  IRON_BODY: {
    id: 'IRON_BODY',
    palette: { deep: '#065F46', mid: '#10B981', bright: '#6EE7B7', core: '#ECFDF5', accent: '#22C55E' },
    fps: 10,
    shapeSummaryTh: 'เกราะหกเหลี่ยมสีเขียวมรกตหนาแน่นพร้อมลูกศรเสริมพลังคู่ซ้าย-ขวา',
    activationDescTh: 'เคลือบเกราะเหล็กมรกตหกเหลี่ยมครอบร่างอย่างหนักแน่น',
    loopDescTh: 'โดมเกราะเขียวมรกตส่องแสงนุ่มพร้อมลูกศรชี้ขึ้นคู่ซ้าย-ขวา',
    expirationDescTh: 'เกราะมรกตแตกออกเป็นเกล็ดพิกเซลสีเขียวเข้ม-อ่อนจางหาย',
  },
};

export interface UnitVisualBuffInput {
  charDef?: CharacterDefinition;
  formMode?: RiderFormMode;
  hp: number;
  atkBuffTurns: number;
  defBuffTurns: number;
  spdBuffTurns: number;
  critBuffTurns: number;
  shieldHp: number;
  regenTurns: number;
  energyRegenTurns: number;
  immunityTurns: number;
  invincibleTurns: number;
  reviveUsed?: boolean;
  dmgCutTurns?: number;
  reflectTurns?: number;
  tauntTurns?: number;
  counterTurns?: number;
  gaugeGuard?: boolean;
  extraLife?: boolean;
  stackCount?: number;
}

export interface ResolvedUnitVisualBuffs {
  /** Active temporary buffs in visual priority order (triggers Activation/Loop/Expiration) */
  activeIds: BuffIconId[];
  /** Unit's own signature aura (rendered subtly when alive) */
  auraId: BuffIconId | null;
  /** Unit's own subtle passive visual (shown softly when no active temp buff crowds it) */
  passiveId: BuffIconId | null;
}

/**
 * Resolves the exact visual buff IDs to draw around a combat sprite,
 * matching each Rider's signature buff identity from the 6-System profile
 * (e.g. Zeztz -> Cyber Bubble, Mao/Wizard -> Energy Barrier, Revi -> Gauge Guard).
 */
export function resolveUnitVisualBuffs(input: UnitVisualBuffInput): ResolvedUnitVisualBuffs {
  if (input.hp <= 0) {
    return { activeIds: [], auraId: null, passiveId: null };
  }

  const profile = input.charDef
    ? resolveRiderBuffProfile(input.charDef, input.formMode || 'BASE')
    : null;
  const sig = new Set<BuffIconId>([
    ...(profile?.signatureBuffs ?? []),
    ...(profile?.activeBuffs ?? []),
  ]);

  const activeIds: BuffIconId[] = [];
  const pushUnique = (id: BuffIconId) => {
    if (!activeIds.includes(id)) activeIds.push(id);
  };

  if (input.invincibleTurns > 0 || (input.dmgCutTurns ?? 0) > 0) {
    pushUnique('RIDER_AEGIS');
  }
  if (input.extraLife) {
    pushUnique('FINAL_FORM_REVIVE');
  }
  if ((input.counterTurns ?? 0) > 0) {
    pushUnique('RIDER_COUNTER');
  }
  if (input.immunityTurns > 0) {
    pushUnique(sig.has('ANTI_HACK') ? 'ANTI_HACK' : 'DEBUFF_IMMUNITY');
  }
  if (input.shieldHp > 0) {
    if (input.gaugeGuard) {
      pushUnique('GAUGE_GUARD');
    } else if (sig.has('CYBER_BUBBLE')) {
      pushUnique('CYBER_BUBBLE');
    } else if (sig.has('ENERGY_BARRIER')) {
      pushUnique('ENERGY_BARRIER');
    } else if (sig.has('RIDER_AEGIS') && !activeIds.includes('RIDER_AEGIS')) {
      pushUnique('RIDER_AEGIS');
    } else {
      pushUnique('RIDER_SHIELD');
    }
  }
  if ((input.reflectTurns ?? 0) > 0) {
    pushUnique('ENERGY_BARRIER');
  }
  if ((input.tauntTurns ?? 0) > 0) {
    pushUnique('DEFENSIVE_WARD');
  }
  if ((input.stackCount ?? 0) > 0) {
    pushUnique('RIDER_POWER_UP');
  }
  if (input.atkBuffTurns > 0) {
    pushUnique(sig.has('RIDER_POWER_UP') && !sig.has('ATK_UP') ? 'RIDER_POWER_UP' : 'ATK_UP');
  }
  if (input.spdBuffTurns > 0) {
    pushUnique('SPEED_UP');
  }
  if (input.critBuffTurns > 0) {
    pushUnique('CRIT_UP');
  }
  if (input.defBuffTurns > 0) {
    pushUnique('DEF_UP');
  }
  if (input.regenTurns > 0) {
    if (sig.has('NANO_REPAIR')) pushUnique('NANO_REPAIR');
    else if (sig.has('VITALITY_SURGE')) pushUnique('VITALITY_SURGE');
    else pushUnique('HP_REGEN');
  }
  if (input.energyRegenTurns > 0) {
    pushUnique('ENERGY_REGEN');
  }

  const auraId: BuffIconId | null = profile ? profile.aura : null;

  let passiveId: BuffIconId | null = null;
  if (profile) {
    if (profile.passive === 'FINAL_FORM_REVIVE') {
      passiveId = input.reviveUsed ? null : 'FINAL_FORM_REVIVE';
    } else if (profile.passive === 'IRON_BODY' || profile.passive === 'TACTICAL_MASTERY') {
      passiveId = profile.passive;
    } else if (profile.passive === 'RIDER_LUCK' || profile.passive === 'RIDER_COUNTER') {
      passiveId = profile.passive;
    }
  }

  return { activeIds, auraId, passiveId };
}

/**
 * Picks the iconic one-shot burst buff VFX for cleanse / restore / heal / counter events.
 */
export function inferCleanseBurstBuffId(charDef?: CharacterDefinition, skill?: SkillDefinition): BuffIconId {
  if (charDef) {
    const profile = resolveRiderBuffProfile(charDef, 'BASE');
    const all = [...profile.signatureBuffs, ...profile.activeBuffs];
    if (all.includes('PURIFY_RESET')) return 'PURIFY_RESET';
    if (all.includes('SYSTEM_RESTORE')) return 'SYSTEM_RESTORE';
    if (all.includes('ANTI_HACK')) return 'ANTI_HACK';
    if (all.includes('CURE_STATUS')) return 'CURE_STATUS';
  }
  if (skill?.actionAdvanceAllyPct || skill?.cleanseTeamDebuffs === 'ALL') {
    return 'PURIFY_RESET';
  }
  return 'CURE_STATUS';
}

export interface PopupBurstSource {
  id: string | number;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'buff';
}

/**
 * Maps transient combat popup notifications to one-shot buff VFX bursts
 * (Activation -> brief hold -> Expiration) without duplicating combat timers.
 */
export function extractBuffBurstsFromPopups(
  popups: PopupBurstSource[],
  charDef?: CharacterDefinition
): Array<{ key: string | number; buffId: BuffIconId }> {
  if (popups.length === 0) return [];
  const out: Array<{ key: string | number; buffId: BuffIconId }> = [];
  for (const p of popups) {
    const upper = p.text.toUpperCase();
    if (upper.includes('CLEANSE')) {
      out.push({ key: p.id, buffId: inferCleanseBurstBuffId(charDef) });
    } else if (upper.includes('RESTORE')) {
      out.push({ key: p.id, buffId: 'SYSTEM_RESTORE' });
    } else if (upper.includes('REVIVE') || upper.includes('REBORN')) {
      out.push({ key: p.id, buffId: 'FINAL_FORM_REVIVE' });
    } else if (upper.includes('COUNTER') && p.tone === 'buff') {
      out.push({ key: p.id, buffId: 'RIDER_COUNTER' });
    } else if (upper.includes('REFRESH')) {
      out.push({ key: p.id, buffId: 'PURIFY_RESET' });
    } else if (upper.includes('DROP') || upper.includes('LUCK')) {
      out.push({ key: p.id, buffId: 'RIDER_LUCK' });
    } else if (upper.includes('FULL') && p.tone === 'heal') {
      out.push({ key: p.id, buffId: 'FULL_RECOVERY' });
    } else if (upper.includes('EPIPHANY')) {
      out.push({ key: p.id, buffId: 'RIDER_POWER_UP' });
    } else if (upper.includes('IMMUNE') && p.tone === 'buff') {
      const profile = charDef ? resolveRiderBuffProfile(charDef, 'BASE') : null;
      const isAntiHack = profile?.signatureBuffs.includes('ANTI_HACK') || profile?.activeBuffs.includes('ANTI_HACK');
      out.push({ key: p.id, buffId: isAntiHack ? 'ANTI_HACK' : 'DEBUFF_IMMUNITY' });
    }
  }
  return out;
}

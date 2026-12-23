import { GameModeId } from '../types/game';

export interface ModeTutorialStepDef {
  title: string;
  body: string;
  highlightHint: string;
}

export interface ModeUnlockDefinition {
  id: GameModeId;
  order: number;
  requiredLevel: number;
  title: string;
  thTitle: string;
  unlockHeadline: string;
  unlockSummary: string;
  rewardGems: number;
  tutorialSteps: [ModeTutorialStepDef, ModeTutorialStepDef];
}

export const MODE_UNLOCKS: ModeUnlockDefinition[] = [
  {
    id: 'STORY',
    order: 1,
    requiredLevel: 1,
    title: 'Story Mode',
    thTitle: 'สำรวจเนื้อเรื่องโลกไรเดอร์',
    unlockHeadline: 'ปลดล็อกโหมดเนื้อเรื่อง: World Exploration!',
    unlockSummary: 'ผจญภัยตามแผนที่ด่านไล่ล่าดาว 3★ เปิดหีบประจำตอน ปลดล็อก Hard / Dark Mode และรับวัสดุอัปเกรดครบเซ็ต',
    rewardGems: 60,
    tutorialSteps: [
      {
        title: '1/2 · เลือก Episode & ไต่แผนที่ด่าน 3★',
        body: 'แต่ละตอนมี 6 ด่านพร้อมเนื้อเรื่องและบอสท้ายตอน ผ่านด่านโดยไม่ให้ทีม HP ต่ำเกินไปและจบภายในเทิร์นที่กำหนดเพื่อคว้า 3 ดาวเต็ม!',
        highlightHint: 'กดที่จุดด่านบนแผนที่เพื่ออ่านบทเนื้อเรื่อง ดูศัตรู และกดเริ่มต่อสู้ได้ทันที',
      },
      {
        title: '2/2 · สะสมดาวเปิดหีบ & ท้าทาย Dark Mode',
        body: 'สะสมดาวครบ 6★ / 12★ / 18★ ในแต่ละตอนเพื่อเปิดหีบรับ Gems, Core Crystal, อุปกรณ์ไรเดอร์ และ Form Catalyst เมื่อทีมแกร่งขึ้นสามารถสลับเป็น Hard หรือ Dark Mode ได้',
        highlightHint: 'กดยืนยันเพื่อรับ +60 Gems และเริ่มบทที่ 1 Kurogatake Awakening ได้เลย!',
      },
    ],
  },
  {
    id: 'CRISIS',
    order: 2,
    requiredLevel: 1,
    title: 'Rider Crisis',
    thTitle: 'ภารกิจวิกฤต',
    unlockHeadline: 'ปลดล็อกโหมดใหม่: Rider Crisis!',
    unlockSummary: 'เปิดปฏิบัติการฟาร์ม EXP, Gold, Core Crystal, Skill Module, Gear Alloy และ Relic (เทียบเท่าระบบ Calyx)',
    rewardGems: 50,
    tutorialSteps: [
      {
        title: '1/2 · เลือกประเภทภารกิจ & ระดับความยาก',
        body: 'เลือกหมวดภารกิจ (Training, Material, Equipment, Skill Trial) และปรับระดับ Normal / Hard / Extreme เพื่อเพิ่มของดรอปตามพลังทีมของคุณ',
        highlightHint: 'ดูแถบตัวกรองหมวดหมู่และความยากด้านล่าง แล้วเลือกด่านที่แนะนำพลังใกล้เคียงทีมคุณ',
      },
      {
        title: '2/2 · เคล็ดลับ Auto Farm ×3',
        body: 'เมื่อผ่านด่านในระดับความยากใดสำเร็จแล้ว ปุ่ม Auto Farm ×3 จะปลดล็อกให้ฟาร์มวัตถุดิบซ้ำได้สูงสุด 3 ครั้ง/วัน (ต่อสู้เองได้ไม่จำกัด)!',
        highlightHint: 'กดปุ่มด้านล่างเพื่อจบการสอนและรับ +50 Gems จากนั้นลองลุยด่าน TR-01 ได้เลย',
      },
    ],
  },
  {
    id: 'BASE',
    order: 3,
    requiredLevel: 1,
    title: 'Rider Base',
    thTitle: 'ฐานบัญชาการ',
    unlockHeadline: 'ปลดล็อกโหมดใหม่: Rider Base!',
    unlockSummary: 'บริหารฐานทัพไรเดอร์ 6 อาคาร ผลิตทรัพยากรออฟไลน์ วิจัยบัฟถาวรทั้งทีม และส่ง Rider ออก Dispatch (เทียบเท่าระบบ Assignments)',
    rewardGems: 50,
    tutorialSteps: [
      {
        title: '1/2 · เก็บผลผลิตออฟไลน์ & อัปเกรดอาคาร',
        body: 'ฐานบัญชาการจะสะสม Gold, EXP, Research Data, Energy และ Gear Alloy ให้อัตโนมัติ กดปุ่ม "เก็บผลผลิตออฟไลน์" เป็นประจำ และอัปเกรด Command Center เพื่อปลดล็อกเลเวลอาคารอื่น',
        highlightHint: 'ลองกดปุ่ม "เก็บผลผลิตออฟไลน์" สีเขียวด้านบน หรือเลือกแท็บ RESEARCH / WORKSHOP / DISPATCH',
      },
      {
        title: '2/2 · วิจัยบัฟถาวร & ส่งภารกิจ Dispatch',
        body: 'นำ Research Data มาวิจัยเพิ่ม ATK/HP/DEF/SPD ถาวรให้ Rider ทุกตัวในแท็บ RESEARCH และส่ง Rider ที่ไม่ได้ลงทีมหลักออกไปทำภารกิจรับ Gems ฟรีในแท็บ DISPATCH',
        highlightHint: 'กดยืนยันด้านล่างเพื่อจบการสอนและรับ +50 Gems',
      },
    ],
  },
  {
    id: 'RAID',
    order: 4,
    requiredLevel: 8,
    title: 'Rider Raid',
    thTitle: 'ศึกบอส Evolto',
    unlockHeadline: 'ปลดล็อกโหมดใหม่: Rider Raid!',
    unlockSummary: 'Total Assault ปะทะบอส Evolto และจอมมาร Ohma Zi-O ทั้งแบบ Daily / Weekly / Season และ Co-op World Boss (เทียบเท่า Echo of War)',
    rewardGems: 100,
    tutorialSteps: [
      {
        title: '1/2 · บอส Total Assault & Co-op World Boss',
        body: 'เลือกบอส Daily / Weekly / Season หรือร่วมโจมตี World Rift: Ultimate Evolto เพื่อสะสมดาเมจรวม 12 เทิร์น ทำคะแนนติดอันดับและรับรางวัล Co-op Milestone',
        highlightHint: 'อ่าน Mechanic เฉพาะตัวของบอสแต่ละตัวให้ดีก่อนกดเข้าปะทะ',
      },
      {
        title: '2/2 · ล่า Relic UR และเซต SECRET สุดแรร์',
        body: 'บอสเรดมีโอกาสดรอป UR Relic และเซตลับ Evolto Black Hole (SECRET) รวมถึง Raid Coins สำหรับแลกอุปกรณ์ UR Sovereign Gear ใน RAID SHOP',
        highlightHint: 'กดจบการสอนเพื่อรับ +100 Gems และเริ่มท้าทายบอส Raid ได้เลย!',
      },
    ],
  },
  {
    id: 'ARENA',
    order: 5,
    requiredLevel: 12,
    title: 'Rider Arena',
    thTitle: 'สนามประลอง',
    unlockHeadline: 'ปลดล็อกโหมดใหม่: Rider Arena!',
    unlockSummary: 'สังเวียนประลอง 3v3 PvP จัดทีมโจมตีและทีมป้องกัน ไต่แรงก์ 5 ลีกสู่ Champion เพื่อชิง Season Gems และกรอบโปรไฟล์',
    rewardGems: 80,
    tutorialSteps: [
      {
        title: '1/2 · ตั้งทีมป้องกัน & ท้าประลองคู่แข่ง',
        body: 'ไปที่แท็บ ATK & DEF TEAMS เพื่อตั้ง Rider 3 คนสำหรับทีมป้องกัน จากนั้นเลือกคู่แข่งในแท็บ CHALLENGERS เพื่อสู้ 3v3 สะสม Rating และ Win Streak',
        highlightHint: 'ยิ่ง Win Streak ต่อเนื่องสูง ยิ่งได้รับ Arena Points ต่อแมตช์มากขึ้น',
      },
      {
        title: '2/2 · ไต่ลีก 5 ระดับ & แลกกรอบ Cosmetics',
        body: 'สะสม Rating จาก Bronze สู่ Champion เพื่อกดรับรางวัลจบซีซันในแท็บ LEAGUES & SEASON และใช้ Arena Points ปลดล็อกกรอบพิเศษหรือ SSR Relic ใน ARENA SHOP',
        highlightHint: 'กดจบการสอนเพื่อรับ +80 Gems และลงสังเวียนประลองได้เลย',
      },
    ],
  },
  {
    id: 'CHESS',
    order: 6,
    requiredLevel: 16,
    title: 'Rider Chess',
    thTitle: 'ไรเดอร์เชส (วางหมากออโต้แบตเทิล)',
    unlockHeadline: 'ปลดล็อกโหมดใหม่: Rider Chess!',
    unlockSummary: 'ศึกวางหมาก Auto-Battler พิกเซล! ซื้อไรเดอร์ ผสมดาว 1★→3★ เปิด Synergy หลอม Driver Key และลุยกระดาน 8 ผู้เล่น',
    rewardGems: 80,
    tutorialSteps: [
      {
        title: '1/2 · ซื้อหมาก 3 ตัวรวมดาว & จัดกระดาน 6 เหลี่ยม',
        body: 'ใช้ Gold ซื้อ Rider จากร้านค้า 5 ช่องด้านล่าง หากสะสมตัวเดียวกันครบ 3 ตัวจะอัปเป็น 2★ และครบ 9 ตัวจะอัปเป็น 3★ (เปลี่ยนร่าง Final Form!) พร้อมเปิด Synergy ประจำยุคและสายอาชีพ',
        highlightHint: 'คลิกตัวละครบนม้านั่งแล้ววางบนกระดานฝั่งเรา (3 แถวล่าง) แนวหน้าวางแถวบนสุดของฝั่งเรา ตัวตีไกลวางแถวหลัง',
      },
      {
        title: '2/2 · ดอกเบี้ย +5G, ชิปโอเวอร์คล็อก และ Driver Key',
        body: 'ทุก 10 Gold ที่เก็บไว้จะได้ดอกเบี้ย +1 Gold/รอบ (สูงสุด +5) เลือกชิปโอเวอร์คล็อกเสริมแกร่งในด่าน 2-1, 3-1, 4-1 และรวมชิ้นส่วนอุปกรณ์กับ Driver Key เพื่อหลอมตรา Trait หรือเข็มขัดจอมทัพ (+1 ช่องทีม)!',
        highlightHint: 'กดจบการสอนเพื่อรับ +80 Gems แล้วเปิดกระดาน Rider Chess ได้เลยทันที!',
      },
    ],
  },
  {
    id: 'TOWER',
    order: 7,
    requiredLevel: 20,
    title: 'Rider Tower',
    thTitle: 'หอคอยไรเดอร์',
    unlockHeadline: 'ปลดล็อกโหมดใหม่: Rider Tower!',
    unlockSummary: 'ท้าทายหอคอย 100 ชั้น ปะทะบอสประจำเขตทุก 10 ชั้น และปลดล็อกร้านค้า Hyper Form Catalyst (เทียบเท่า Forgotten Hall)',
    rewardGems: 60,
    tutorialSteps: [
      {
        title: '1/2 · ไต่หอคอย 100 ชั้น & กติกาพิเศษ',
        body: 'ท้าทายหอคอยทีละชั้นเพื่อรับ Tower Medals, Gems และ Relic โดยแต่ละชั้นจะมีเงื่อนไขพิเศษ และทุกชั้นที่ลงท้ายด้วย 0 จะพบบอสใหญ่ประจำเขต',
        highlightHint: 'สังเกตแท็บ 100 FLOORS และ SEASON CHALLENGE สำหรับดูอันดับเทียบกับคู่แข่ง',
      },
      {
        title: '2/2 · ร้านค้าเฉพาะโหมด: Hyper Form Catalyst!',
        body: 'ในแท็บ TOWER SHOP มีไอเทม Hyper Form Catalyst (วางขายเฉพาะโหมดนี้เท่านั้น!) สำหรับนำไปปลดล็อกการเปลี่ยนร่าง Final Form ของมาสค์ไรเดอร์ทุกตัวในหน้า Heroes',
        highlightHint: 'กดจบการสอนเพื่อรับ +60 Gems และเริ่มไต่หอคอยชั้นที่ 1 ได้ทันที',
      },
    ],
  },
  {
    id: 'DIMENSION',
    order: 8,
    requiredLevel: 25,
    title: 'Rider Dimension',
    thTitle: 'สำรวจมิติ',
    unlockHeadline: 'ปลดล็อกโหมดสูงสุด: Rider Dimension!',
    unlockSummary: 'เปิดแผนที่สำรวจมิติสไตล์ Roguelike 5 ขั้นตอน เลือก Blessing บัฟพิเศษ และฟาร์ม Dimension Coin แลก Relic ระดับสูง (เทียบเท่า Simulated Universe)',
    rewardGems: 80,
    tutorialSteps: [
      {
        title: '1/2 · เลือกระดับมิติ & สะสม Blessing',
        body: 'เริ่มสำรวจจาก World I และเลือก 1 ใน 3 Dimension Blessing เพื่อเสริมพลังทีมตลอดการสำรวจ จากนั้นเลือกเดินผ่านห้อง Combat, Elite, Rest, Treasure หรือ Shop ในแต่ละขั้น',
        highlightHint: 'ค่า HP ของทีมจะต่อเนื่องตลอด 5 ขั้นตอน ควรแวะห้อง Rest หรือ Shop หากพลังชีวิตทีมเหลือน้อย',
      },
      {
        title: '2/2 · พิชิตบอสมิติ & ร้านค้า Dimension Shop',
        body: 'เอาชนะบอสประจำมิติในขั้นที่ 5 เพื่อรับ Dimension Coins, Weekly Score, Gems และ Relic แล้วนำเหรียญมาแลก SSR Relic หรือ Core Crystal ได้ที่แท็บ DIMENSION SHOP',
        highlightHint: 'กดจบการสอนเพื่อรับ +80 Gems และเปิดใช้งานทุกโหมดในเกมครบ 100%!',
      },
    ],
  },
];

export const MODE_UNLOCK_MAP: Record<GameModeId, ModeUnlockDefinition> = Object.fromEntries(
  MODE_UNLOCKS.map((m) => [m.id, m])
) as Record<GameModeId, ModeUnlockDefinition>;

export function isModeUnlocked(modeId: GameModeId, commanderLevel: number): boolean {
  const def = MODE_UNLOCK_MAP[modeId];
  return def ? commanderLevel >= def.requiredLevel : true;
}

export function getNextLockedMode(commanderLevel: number): ModeUnlockDefinition | null {
  return MODE_UNLOCKS.find((m) => commanderLevel < m.requiredLevel) || null;
}

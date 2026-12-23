import React, { useMemo, useState } from 'react';
import { Backpack, Compass, Gem, HelpCircle, Info, Sparkles, Swords, Zap } from 'lucide-react';
import { MODE_UNLOCKS } from '../data/modeUnlocks';
import { PlayerSaveState, Rarity } from '../types/game';
import { DEFAULT_GACHA_RATES, RARITY_COLORS } from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';
import { ITEM_META, ItemIcon, ItemIconId } from './ItemIcon';
import { RIDER_ROLES, ROLE_META, RoleIcon } from './RoleBadge';

type ItemCategory = 'ALL' | 'CURRENCY' | 'PROGRESSION' | 'MODE_COIN' | 'CRAFTING';

interface ItemGuideEntry {
  id: ItemIconId;
  category: Exclude<ItemCategory, 'ALL'>;
  categoryLabel: string;
  usageTh: string;
  sourcesTh: string[];
  tipTh: string;
}

const ITEM_GUIDE_ENTRIES: ItemGuideEntry[] = [
  {
    id: 'gold',
    category: 'CURRENCY',
    categoryLabel: 'สกุลเงินหลัก',
    usageTh: 'ใช้อัปเลเวลไรเดอร์, อัปเกรดอุปกรณ์ (Relic), วิวัฒนาการ, และอัปเกรดอาคารในฐานบัญชาการ',
    sourcesTh: ['Infinite Mode & ลาดตระเวน (Patrol)', 'Story Mode & Rider Crisis', 'Rider Base (เก็บผลผลิตออฟไลน์)', 'ขาย/ย่อย Relic ที่ไม่ใช้'],
    tipTh: 'หาก Gold ขาดช่วงต้นเกม ให้เน้นลง Rider Crisis หมวด Training หรือกดรับผลผลิตออฟไลน์สม่ำเสมอ',
  },
  {
    id: 'gem',
    category: 'CURRENCY',
    categoryLabel: 'สกุลเงินพรีเมียม',
    usageTh: 'ใช้สุ่มอัญเชิญไรเดอร์ (Summon), เติมพลังงานลาดตระเวน (Energy Cell), และเติม Stamina เนื้อเรื่อง',
    sourcesTh: ['ผ่านด่าน Story Mode & เปิดหีบ 3★', 'ภารกิจรายวัน/สัปดาห์/เดือน', 'ไต่หอคอย Tower & ซีซัน Arena', 'ปลดล็อกโหมดใหม่ & กิจกรรม'],
    tipTh: 'เก็บไว้กดสุ่มแบนเนอร์ Event Limited (การันตี 5★ ที่ 90 โรล / Soft Pity ที่ 74)',
  },
  {
    id: 'gemCluster',
    category: 'CURRENCY',
    categoryLabel: 'สกุลเงินพรีเมียม',
    usageTh: 'กลุ่มเพชร Rider Gem ปริมาณมาก ใช้รวมเข้ายอดเพชรหลักของบัญชี',
    sourcesTh: ['รางวัลจบตอน Story Mode', 'Milestone บอส Raid & ซีซัน', 'รางวัลโค้ดแลกรับพิเศษ'],
    tipTh: 'จะถูกเพิ่มเข้ายอด Rider Gem อัตโนมัติเมื่อกดรับรางวัล',
  },
  {
    id: 'summonTicket',
    category: 'CURRENCY',
    categoryLabel: 'ตั๋วอัญเชิญ',
    usageTh: 'ตั๋วสำหรับสุ่มกาชาในกิจกรรม Mythic Event และแบนเนอร์พิเศษ',
    sourcesTh: ['กิจกรรม Mythic Event', 'ภารกิจพิเศษ & รางวัลล็อกอิน', 'ร้านค้ากิจกรรม'],
    tipTh: 'ใช้ให้ครบก่อนกิจกรรมสิ้นสุดเพื่อไม่ให้พลาดตัวละคร Limited',
  },
  {
    id: 'exp',
    category: 'PROGRESSION',
    categoryLabel: 'อัปเกรดตัวละคร',
    usageTh: 'ใช้เพิ่มเลเวลไรเดอร์ตั้งแต่ Lv.1 → Lv.100 เพื่อเพิ่ม HP / ATK / DEF / SPD',
    sourcesTh: ['Story Mode & Infinite Mode', 'Rider Crisis (หมวด Training TR-01)', 'Rider Base (Training Hall)', 'ภารกิจรายวัน'],
    tipTh: 'เน้นปั้นทีมหลัก 3 ตัวให้เลเวลนำก่อน แล้วค่อยกระจายไปตัวสำรองสำหรับ Raid / Tower',
  },
  {
    id: 'commanderExp',
    category: 'PROGRESSION',
    categoryLabel: 'อัปเกรดบัญชี',
    usageTh: 'เพิ่มระดับ Commander Level (Rank) เพื่อปลดล็อกโหมดเกมทั้ง 8 โหมด',
    sourcesTh: ['ผ่านด่าน Story Mode', 'โหมด Rider Crisis & Infinite', 'ภารกิจรายวัน (Daily Missions)'],
    tipTh: 'ปลดล็อกโหมดครบทุกโหมดที่ Commander Lv.25 (Rider Dimension)',
  },
  {
    id: 'coreCrystal',
    category: 'PROGRESSION',
    categoryLabel: 'อัปเกรดตัวละคร',
    usageTh: 'ใช้ปลุกพลัง (Awakening) และวิวัฒนาการ (Evolution) ไรเดอร์เพื่อปลดล็อกสเตตัสสูงขึ้น',
    sourcesTh: ['Rider Crisis (Material MT-01)', 'Story Mode & หีบดาว 3★', 'Dimension Shop & ภารกิจ'],
    tipTh: 'ปลดล็อก Auto Farm ×3 ในด่าน Material เพื่อเก็บได้ไวทุกวัน',
  },
  {
    id: 'skillModule',
    category: 'PROGRESSION',
    categoryLabel: 'อัปเกรดตัวละคร',
    usageTh: 'ใช้อัปเลเวลสกิล (Basic / Active / Ultimate) ของไรเดอร์ สูงสุด Lv.10',
    sourcesTh: ['Rider Crisis (Skill Trial SK-01)', 'Story Mode ด่านท้ายตอน', 'หีบภารกิจรายสัปดาห์'],
    tipTh: 'อัปสกิลของตัวทำดาเมจหลัก (DPS) ก่อนจะช่วยให้ผ่านด่านบอสเร็วขึ้นมาก',
  },
  {
    id: 'formCatalyst',
    category: 'PROGRESSION',
    categoryLabel: 'ของแรร์เปลี่ยนร่าง',
    usageTh: 'ใช้ปลดล็อก Final Form (ร่างสุดยอด) ของมาสค์ไรเดอร์ เพื่อรับสกิลใหม่ สไปรต์ใหม่ และพลังเพิ่ม!',
    sourcesTh: ['Tower Shop (ใช้ Tower Medal แลก)', 'หีบดาวสูงใน Story Mode', 'ภารกิจรายเดือน & Milestone'],
    tipTh: 'ไต่ Rider Tower ถึงชั้นบอสทุก 10 ชั้นเพื่อฟาร์ม Tower Medal แลก Catalyst ได้สม่ำเสมอ',
  },
  {
    id: 'energyCapsule',
    category: 'PROGRESSION',
    categoryLabel: 'พลังงานฟาร์ม',
    usageTh: 'ใช้ส่งทีมออกลาดตระเวน (Patrol Farming) เพื่อฟาร์ม Gold, EXP, Gem และวัสดุแบบออโต้',
    sourcesTh: ['ฟื้นฟูอัตโนมัติตามเวลา', 'ใช้ Rider Gem แลกเพิ่มได้ทุกวัน', 'รางวัลภารกิจ'],
    tipTh: 'อย่าปล่อยให้เซลล์พลังงานเต็มขีดจำกัด กด Patrol หรือ Instant Patrol ก่อนออกจากเกม',
  },
  {
    id: 'dimensionCoin',
    category: 'MODE_COIN',
    categoryLabel: 'เหรียญโหมดเฉพาะ',
    usageTh: 'ใช้แลก SSR Relic, Core Crystal และวัสดุหายากในร้านค้า Dimension Shop',
    sourcesTh: ['Rider Dimension (โหมด Roguelike 5 ขั้นตอน)', 'รางวัลคะแนนรายสัปดาห์ Dimension'],
    tipTh: 'เลือก Blessing ให้เข้ากับสไตล์ทีม (ATK/Crit หรือ Shield/Heal) จะเคลียร์ World สูงได้ง่าย',
  },
  {
    id: 'raidCoin',
    category: 'MODE_COIN',
    categoryLabel: 'เหรียญโหมดเฉพาะ',
    usageTh: 'ใช้แลกอุปกรณ์ระดับ UR Sovereign Gear และวัสดุหายากในร้านค้า Raid Shop',
    sourcesTh: ['Rider Raid (Daily / Weekly / Season Boss)', 'Co-op World Rift: Ultimate Evolto'],
    tipTh: 'แม้ไม่ชนะบอสเต็มหลอดก็ยังได้รับเหรียญตามดาเมจสะสม 12 เทิร์น',
  },
  {
    id: 'towerMedal',
    category: 'MODE_COIN',
    categoryLabel: 'เหรียญโหมดเฉพาะ',
    usageTh: 'ใช้แลก Form Catalyst (ของปลดล็อก Final Form) ในร้านค้า Tower Shop',
    sourcesTh: ['Rider Tower (หอคอย 100 ชั้น)', 'รางวัลบอสทุก 10 ชั้น & ซีซัน'],
    tipTh: 'จัดทีมมีตัวล้างดีบัฟและกันเกราะเมื่อเจอเงื่อนไขพิเศษชั้นสูงๆ',
  },
  {
    id: 'arenaPoint',
    category: 'MODE_COIN',
    categoryLabel: 'เหรียญโหมดเฉพาะ',
    usageTh: 'ใช้แลกกรอบโปรไฟล์ Cosmetics พิเศษ และ SSR Relic ในร้านค้า Arena Shop',
    sourcesTh: ['Rider Arena (3v3 PvP)', 'รางวัล Win Streak & เลื่อนลีก'],
    tipTh: 'ตั้งทีมป้องกัน (Defense Team) ให้แข็งแกร่งและรักษา Win Streak เพื่อรับแต้มเพิ่ม',
  },
  {
    id: 'chessPoints',
    category: 'MODE_COIN',
    categoryLabel: 'เหรียญโหมดเฉพาะ',
    usageTh: 'แต้มสะสมจากโหมดวางหมาก Rider Chess สำหรับจัดอันดับและรับรางวัล',
    sourcesTh: ['โหมด Rider Chess (Auto-Battler 8 ผู้เล่น)'],
    tipTh: 'เก็บ Gold ให้ครบ 10 / 20 / 30 / 40 / 50 เพื่อรับดอกเบี้ยสูงสุด +5 Gold/รอบ',
  },
  {
    id: 'gearAlloy',
    category: 'CRAFTING',
    categoryLabel: 'สร้าง & ฐานทัพ',
    usageTh: 'ใช้อัปเกรดอาคารในฐานบัญชาการ (Rider Base) และคราฟต์/หลอมอุปกรณ์ใน Workshop',
    sourcesTh: ['Rider Crisis (Material MT-01)', 'Rider Base (เก็บผลผลิตออฟไลน์)', 'Story Mode'],
    tipTh: 'อัปเกรด Command Center ก่อนเสมอ เพื่อปลดเพดานเลเวลของอาคารอื่นทั้งหมด',
  },
  {
    id: 'researchData',
    category: 'CRAFTING',
    categoryLabel: 'สร้าง & ฐานทัพ',
    usageTh: 'ใช้วิจัยเทคโนโลยีถาวรในแท็บ Research ของ Rider Base (+ATK / HP / DEF / SPD ทั้งทีม!)',
    sourcesTh: ['Rider Base (Research Lab & ออฟไลน์)', 'ภารกิจ Dispatch'],
    tipTh: 'ผลวิจัยมีผลกับไรเดอร์ "ทุกตัวในบัญชี" และทุกโหมดต่อสู้ คุ้มค่ามากระยะยาว',
  },
  {
    id: 'baseEnergy',
    category: 'CRAFTING',
    categoryLabel: 'สร้าง & ฐานทัพ',
    usageTh: 'พลังงานฐานทัพสำหรับสั่งคราฟต์อุปกรณ์ที่ Workshop และส่งภารกิจ Dispatch',
    sourcesTh: ['Rider Base (Generator ผลิตอัตโนมัติ)', 'เก็บผลผลิตออฟไลน์'],
    tipTh: 'หมั่นส่งไรเดอร์ที่ไม่ได้ลงทีมหลักไปทำ Dispatch เพื่อฟาร์ม Gems และวัสดุฟรี',
  },
  {
    id: 'relic',
    category: 'CRAFTING',
    categoryLabel: 'อุปกรณ์ไรเดอร์',
    usageTh: 'กล่องสุ่ม/อุปกรณ์สวมใส่ 4 ช่อง (หัว · ชุด · ถุงมือ · รองเท้า) ใส่ครบ 2/4 ชิ้นรับโบนัสเซต!',
    sourcesTh: ['Rider Crisis (Equipment EQ-01)', 'Tower, Dimension, Arena & Raid', 'หลอมใน Bag → Belt Forge'],
    tipTh: 'รองเท้า (Boots) ควรเน้น Main Stat เป็น SPD · หัวเน้น HP · ถุงมือเน้น ATK หรือ CRIT',
  },
];

function getOwnedItemCount(save: PlayerSaveState, id: ItemIconId): number | string {
  switch (id) {
    case 'gold': return save.gold ?? 0;
    case 'gem': return save.gems ?? 0;
    case 'gemCluster': return save.gems ?? 0;
    case 'exp': return save.expPool ?? 0;
    case 'commanderExp': return save.commanderExp ?? 0;
    case 'dimensionCoin': return save.dimensionCoins ?? 0;
    case 'raidCoin': return save.raidCoins ?? 0;
    case 'towerMedal': return save.towerMedals ?? 0;
    case 'arenaPoint': return save.arenaPoints ?? 0;
    case 'researchData': return save.researchData ?? 0;
    case 'baseEnergy': return save.baseEnergy ?? 0;
    case 'energyCapsule': return save.patrol?.energyCapsules ?? 0;
    case 'coreCrystal': return save.materials?.coreCrystal ?? 0;
    case 'skillModule': return save.materials?.skillModule ?? 0;
    case 'gearAlloy': return save.materials?.gearAlloy ?? 0;
    case 'formCatalyst': return save.materials?.formCatalyst ?? 0;
    case 'chessPoints': return save.riderChess?.chessPoints ?? 0;
    case 'summonTicket': return save.mythicEvent?.summonCount !== undefined ? 'Event' : 0;
    case 'relic': return save.inventory?.length ?? 0;
    default: return 0;
  }
}

interface ItemsCodexPanelProps {
  save: PlayerSaveState;
  searchQuery?: string;
}

export const ItemsCodexPanel: React.FC<ItemsCodexPanelProps> = ({ save, searchQuery = '' }) => {
  const [cat, setCat] = useState<ItemCategory>('ALL');
  const q = searchQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return ITEM_GUIDE_ENTRIES.filter((entry) => {
      if (cat !== 'ALL' && entry.category !== cat) return false;
      if (!q) return true;
      const meta = ITEM_META[entry.id];
      return (
        meta.label.toLowerCase().includes(q) ||
        meta.shortLabel.toLowerCase().includes(q) ||
        meta.descTh.toLowerCase().includes(q) ||
        entry.usageTh.toLowerCase().includes(q) ||
        entry.sourcesTh.some((s) => s.toLowerCase().includes(q)) ||
        entry.tipTh.toLowerCase().includes(q)
      );
    });
  }, [cat, q]);

  return (
    <div className="space-y-4 min-w-0">
      {/* Header + Filter */}
      <section className="bg-[#0B0E1A] pixel-frame border-amber-500/50 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono tracking-widest text-amber-300 uppercase">
              ITEM &amp; RESOURCE ENCYCLOPEDIA · คู่มือไอเทม &amp; เหรียญทั้งหมด
            </div>
            <h3
              className="text-base sm:text-lg font-bold text-white flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Backpack className="w-4 h-4 text-amber-300" />
              <span>อธิบายไอเทม แหล่งหา และจำนวนที่มีอยู่ ({ITEM_GUIDE_ENTRIES.length} รายการ)</span>
            </h3>
          </div>
          <div className="text-[11px] font-mono text-slate-300">
            วัสดุพิเศษ: <strong className="text-sky-300">Relic Remains {save.materials?.relicRemains ?? 0}</strong> ·{' '}
            <strong className="text-fuchsia-300">Resin {save.materials?.selfModelingResin ?? 0}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `ทั้งหมด (${ITEM_GUIDE_ENTRIES.length})` },
              { id: 'CURRENCY', label: 'สกุลเงิน & ตั๋ว' },
              { id: 'PROGRESSION', label: 'อัปเกรด & พลังงาน' },
              { id: 'MODE_COIN', label: 'เหรียญโหมด' },
              { id: 'CRAFTING', label: 'ฐานทัพ & อุปกรณ์' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundFx.tap();
                setCat(tab.id);
              }}
              className={`px-3 py-1.5 text-[11px] font-mono font-bold pixel-btn cursor-pointer ${
                cat === tab.id
                  ? 'bg-amber-400 text-[#090B14]'
                  : 'bg-[#12172B] text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Item Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredItems.map((entry) => {
          const meta = ITEM_META[entry.id];
          const owned = getOwnedItemCount(save, entry.id);
          return (
            <article
              key={entry.id}
              className="bg-[#0B0E1A] border border-white/15 hover:border-amber-400/50 transition-colors p-3.5 space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-[#12172B] border border-white/15 flex items-center justify-center shrink-0">
                  <ItemIcon id={entry.id} size={34} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className={`text-sm font-bold ${meta.textClass}`}>{meta.label}</div>
                      <div className="text-[10px] font-mono text-slate-400">{entry.categoryLabel}</div>
                    </div>
                    <div className="text-right shrink-0 bg-[#080B14] border border-white/10 px-2 py-0.5">
                      <div className="text-[8px] font-mono text-slate-400 uppercase">มีอยู่</div>
                      <div className="text-xs font-mono font-bold text-white tabular-nums">
                        {typeof owned === 'number' ? owned.toLocaleString() : owned}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div>
                  <span className="text-amber-300 font-bold">วิธีใช้: </span>
                  <span className="text-slate-200">{entry.usageTh}</span>
                </div>
                <div>
                  <div className="text-cyan-300 font-bold mb-0.5">แหล่งหา (Where to get):</div>
                  <div className="flex flex-wrap gap-1">
                    {entry.sourcesTh.map((src) => (
                      <span
                        key={src}
                        className="px-1.5 py-0.5 bg-[#121A30] border border-cyan-500/25 text-[10px] text-cyan-100"
                      >
                        • {src}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="bg-[#0F1E24] border border-emerald-500/30 px-2 py-1 text-[11px] text-emerald-200">
                  <strong className="text-emerald-300">เคล็ดลับ:</strong> {entry.tipTh}
                </div>
              </div>
            </article>
          );
        })}
        {filteredItems.length === 0 && (
          <div className="md:col-span-2 text-center py-8 text-xs text-slate-400 bg-[#0B0E1A] border border-white/10">
            ไม่พบไอเทมที่ตรงกับคำค้นหา
          </div>
        )}
      </section>

      {/* Bonus: Gacha Rates & Relic Upgrade Quick Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-[#0B0E1A] border border-pink-500/40 p-3.5 space-y-2.5">
          <div className="text-xs font-mono font-bold text-pink-300 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>อัตราการสุ่มอัญเชิญ &amp; การันตี (Summon Rates &amp; Pity)</span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
            {(['UR', 'SSR', 'SR', 'R'] as const).map((r) => (
              <div key={r} className={`p-2 border ${RARITY_COLORS[r].bg} ${RARITY_COLORS[r].border}`}>
                <div className={`text-xs font-bold ${RARITY_COLORS[r].text}`}>{r}</div>
                <div className="text-sm font-bold text-white">{DEFAULT_GACHA_RATES[r]}%</div>
              </div>
            ))}
          </div>
          <div className="text-[11px] text-slate-300 space-y-1">
            <div>• <strong>Event Banner:</strong> Soft Pity ที่โรล 74 · Hard Pity การันตี UR ที่โรล <strong>90</strong></div>
            <div>• <strong>4★ Guarantee:</strong> การันตี SSR หรือ SR ทุก <strong>10 โรล</strong></div>
            <div>• <strong>SECRET Set / Hyper Muteki:</strong> หาได้จากกิจกรรมพิเศษและ Raid Drop (0.002% สำหรับเซตลับ)</div>
          </div>
        </div>

        <div className="bg-[#0B0E1A] border border-cyan-500/40 p-3.5 space-y-2.5">
          <div className="text-xs font-mono font-bold text-cyan-300 inline-flex items-center gap-1.5">
            <Gem className="w-3.5 h-3.5" />
            <span>ไอเทมพิเศษ: กาชัท Hyper Muteki &amp; Belt Forge</span>
          </div>
          <div className="text-[11px] text-slate-300 space-y-1.5 leading-relaxed">
            <div>
              • <strong className="text-amber-300">Maximum Mighty X / Hyper Muteki Gashat:</strong>{' '}
              ไอเทมเนื้อเรื่องสำหรับปลดล็อกร่างสูงสุด Hyper Muteki ของ Ex-Aid (ปัจจุบันมี:{' '}
              <strong className="text-white">{save.materials?.maximumMightyXGashat ?? 0}</strong> /{' '}
              <strong className="text-yellow-300">{save.materials?.hyperMutekiGashat ?? 0}</strong>)
            </div>
            <div>
              • <strong className="text-sky-300">Relic Remains:</strong> ได้จากการย่อย Relic ที่ไม่ใช้ นำไปหลอมสุ่มชิ้นใหม่ใน{' '}
              <strong>Bag → Belt Forge</strong>
            </div>
            <div>
              • <strong className="text-fuchsia-300">Self-Modeling Resin:</strong>{' '}
              ใช้เลือก Main Stat ที่ต้องการได้ 100% เมื่อหลอม Relic (เช่น Boots SPD หรือ Weapon CRIT!)
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

interface GameGuideCodexPanelProps {
  commanderLevel: number;
}

export const GameGuideCodexPanel: React.FC<GameGuideCodexPanelProps> = ({ commanderLevel }) => {
  return (
    <div className="space-y-4 min-w-0">
      {/* Roles & Combat Quick Guide */}
      <section className="bg-[#0B0E1A] pixel-frame border-cyan-500/45 p-3.5 sm:p-4 space-y-3">
        <div>
          <div className="text-[10px] font-mono tracking-widest text-cyan-300 uppercase">
            BEGINNER &amp; ADVANCED GUIDE · คู่มือระบบเกมทั้งหมด
          </div>
          <h3
            className="text-base sm:text-lg font-bold text-white flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <HelpCircle className="w-4 h-4 text-cyan-300" />
            <span>สายอาชีพ, ระบบ AP/Energy &amp; โหมดการเล่นทั้ง 8 โหมด</span>
          </h3>
        </div>

        {/* 3 Roles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {RIDER_ROLES.map((role) => {
            const meta = ROLE_META[role];
            return (
              <div key={role} className={`p-3 border ${meta.bgClass} ${meta.borderClass} space-y-1`}>
                <div className="flex items-center gap-2">
                  <RoleIcon role={role} size={24} />
                  <div className={`text-sm font-bold font-mono ${meta.textClass}`}>{meta.label}</div>
                </div>
                <div className="text-xs text-slate-200">{meta.descTh}</div>
                <div className="text-[10px] text-slate-400">
                  {role === 'DPS'
                    ? 'แนะนำ Relic: ATK%, CRIT Rate, CRIT DMG, DEF Pen'
                    : role === 'Support'
                      ? 'แนะนำ Relic: SPD (ชิงเปิดเทิร์น), HP%, Energy Regen'
                      : 'แนะนำ Relic: HP%, DEF%, Shield Strength, Effect Res'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Core Mechanics Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
          <div className="bg-[#111629] border border-white/10 p-2.5 space-y-1">
            <div className="text-amber-300 font-mono font-bold flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> ระบบ AP (Action Points)
            </div>
            <p className="text-slate-300 leading-relaxed">
              แชร์ร่วมกันทั้งทีม: ท่า <strong>Basic (+1 AP)</strong> ช่วยเติมแต้ม · ท่า <strong>Active (−1 ถึง −2 AP)</strong> ใช้แต้มเพื่อทำคอมโบแรงหรือบัฟทีม
            </p>
          </div>
          <div className="bg-[#111629] border border-white/10 p-2.5 space-y-1">
            <div className="text-sky-300 font-mono font-bold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> เกจ Energy &amp; Ultimate
            </div>
            <p className="text-slate-300 leading-relaxed">
              ตีปกติ/โดนตี/ใช้สกิลจะเติมเกจ Energy เมื่อครบ <strong>100/100</strong> สามารถปล่อยท่าไม้ตาย Ultimate Cutscene แทรกเทิร์นได้!
            </p>
          </div>
          <div className="bg-[#111629] border border-white/10 p-2.5 space-y-1">
            <div className="text-emerald-300 font-mono font-bold flex items-center gap-1">
              <Swords className="w-3.5 h-3.5" /> ตำแหน่งจัดทีม 3 ช่อง
            </div>
            <p className="text-slate-300 leading-relaxed">
              สูตรทีมสมดุล: <strong>Vanguard</strong> (Tank/เปิดเกราะ) + <strong>Center</strong> (DPS ปิดเกม) + <strong>Rear</strong> (Support เติม AP/ฮีล)
            </p>
          </div>
          <div className="bg-[#111629] border border-white/10 p-2.5 space-y-1">
            <div className="text-fuchsia-300 font-mono font-bold flex items-center gap-1">
              <Info className="w-3.5 h-3.5" /> Final Form &amp; วิวัฒนาการ
            </div>
            <p className="text-slate-300 leading-relaxed">
              ใช้ <strong>Form Catalyst</strong> (จาก Tower Shop) ปลดล็อกร่างสุดยอดให้ไรเดอร์ในหน้า HEROES เพื่ออัปเกรดสกิลและท่าไม้ตาย
            </p>
          </div>
        </div>
      </section>

      {/* All 8 Game Modes Encyclopedia */}
      <section className="space-y-2.5">
        <div className="text-xs font-mono font-bold text-violet-300 uppercase flex items-center gap-1.5">
          <Compass className="w-4 h-4" />
          <span>สารานุกรมโหมดการเล่นทั้ง 8 โหมด (ปลดล็อกตาม Commander Rank)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {MODE_UNLOCKS.map((mode) => {
            const unlocked = commanderLevel >= mode.requiredLevel;
            return (
              <div
                key={mode.id}
                className={`p-3.5 border space-y-2 ${
                  unlocked
                    ? 'bg-[#0B0E1A] border-emerald-500/40'
                    : 'bg-[#0C0F1A] border-white/10 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">
                      {mode.title}{' '}
                      <span className="text-xs text-amber-200 font-normal">· {mode.thTitle}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      ปลดล็อกที่ Commander Lv.{mode.requiredLevel} · รางวัลปลดล็อก +{mode.rewardGems} Gems
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${
                      unlocked
                        ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-600 text-slate-400'
                    }`}
                  >
                    {unlocked ? 'UNLOCKED' : `LV.${mode.requiredLevel}`}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{mode.unlockSummary}</p>
                <div className="space-y-1 text-[11px] text-slate-400">
                  {mode.tutorialSteps.map((step) => (
                    <div key={step.title} className="bg-[#111629] border border-white/5 px-2 py-1">
                      <div className="text-cyan-300 font-semibold text-[10px]">{step.title}</div>
                      <div className="text-slate-300 leading-snug">{step.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

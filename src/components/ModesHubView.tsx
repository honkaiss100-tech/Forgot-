import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Castle,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Infinity as InfinityIcon,
  LayoutGrid,
  Lock,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import modeInfiniteBanner from '../assets/images/mode_infinite_banner_1797935416327.jpg';
import { getArenaLeague } from '../data/modesData';
import { MODE_UNLOCK_MAP, isModeUnlocked } from '../data/modeUnlocks';
import { AuthSession } from '../services/authService';
import { OnlineLeaderboardCategory } from '../services/onlineService';
import { GameModeId, PlayerSaveState } from '../types/game';
import {
  calculateBaseOfflineProduction,
  getCommanderProgress,
  getTotalCommanderExpForLevel,
} from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';
import { ItemAmount, ItemIcon, ItemIconId } from './ItemIcon';
import { ModeBattleConfig } from './ModeBattleModal';
import { ArenaView } from './modes/ArenaView';
import { BaseView } from './modes/BaseView';
import { CrisisView } from './modes/CrisisView';
import { DimensionView } from './modes/DimensionView';
import { RaidView } from './modes/RaidView';
import { RiderChessView } from './modes/RiderChessView';
import { StoryModeView } from './modes/StoryModeView';
import { TowerView } from './modes/TowerView';

interface ModesHubViewProps {
  save: PlayerSaveState;
  authSession?: AuthSession;
  initialMode?: GameModeId | 'OVERVIEW';
  forcedTutorialMode?: GameModeId | null;
  forcedGuideStep?: 0 | 1;
  onAdvanceTutorialStep?: () => void;
  onCompleteTutorial?: (modeId: GameModeId) => void;
  onGoToBattle?: () => void;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onLaunchBattle: (config: ModeBattleConfig) => void;
  onGoToTeam: () => void;
  onOpenLeaderboard?: (category?: OnlineLeaderboardCategory) => void;
  onOpenAuthModal?: () => void;
}

const MODE_TABS: Array<{
  id: 'OVERVIEW' | GameModeId;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'OVERVIEW', shortLabel: 'ศูนย์รวม', icon: LayoutGrid },
  { id: 'STORY', shortLabel: '1. Story', icon: BookOpen },
  { id: 'CRISIS', shortLabel: '2. Crisis', icon: ShieldAlert },
  { id: 'BASE', shortLabel: '3. Base', icon: Building2 },
  { id: 'RAID', shortLabel: '4. Raid', icon: Flame },
  { id: 'ARENA', shortLabel: '5. Arena', icon: Swords },
  { id: 'CHESS', shortLabel: '6. Chess', icon: Crown },
  { id: 'TOWER', shortLabel: '7. Tower', icon: Castle },
  { id: 'DIMENSION', shortLabel: '8. Dimension', icon: Compass },
];

export const ModesHubView: React.FC<ModesHubViewProps> = ({
  save,
  authSession,
  initialMode = 'OVERVIEW',
  forcedTutorialMode = null,
  forcedGuideStep = 0,
  onAdvanceTutorialStep,
  onCompleteTutorial,
  onGoToBattle,
  onUpdateSave,
  onLaunchBattle,
  onGoToTeam,
  onOpenLeaderboard,
  onOpenAuthModal,
}) => {
  const [selectedMode, setSelectedMode] = useState<'OVERVIEW' | GameModeId>(
    forcedTutorialMode || initialMode
  );

  useEffect(() => {
    setSelectedMode(forcedTutorialMode || initialMode);
  }, [forcedTutorialMode, initialMode]);

  const commanderProgress = getCommanderProgress(save);
  const commanderLevel = commanderProgress.level;
  const effectiveCmdExp = commanderProgress.totalExp;
  const cmdPct =
    commanderProgress.nextLevelExp > 0
      ? Math.min(100, Math.round((commanderProgress.currentLevelExp / commanderProgress.nextLevelExp) * 100))
      : 100;
  const prod = calculateBaseOfflineProduction(save.base);
  const arenaLeague = getArenaLeague(save.arena.rating);
  const crisisClearedCount = Object.values(save.crisis.cleared).filter((arr) => arr.length > 0).length;

  const storyStarsEarned = Object.values(save.storyMode?.stageStars || {}).reduce(
    (sum, rec) => sum + (rec.NORMAL || 0) + (rec.HARD || 0) + (rec.DARK || 0),
    0
  );
  const infiniteFloor = save.infiniteFloor || 1;
  const infiniteBestFloor = save.infiniteBestFloor || 0;
  const infiniteBossIn = infiniteFloor % 3 === 0 ? 0 : 3 - (infiniteFloor % 3);

  const modeCards: Array<{
    id: GameModeId;
    num: string;
    title: string;
    thTitle: string;
    summary: string;
    keyRole: string;
    rewardItems: ItemIconId[];
    statusText: string;
    accentColor: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'STORY',
      num: '01',
      title: 'Story Mode',
      thTitle: 'สำรวจโลกเนื้อเรื่อง',
      summary: 'แผนที่ผจญภัย 4 ตอน 24 ด่าน (Normal/Hard/Dark) สะสมดาว 3★ เปิดหีบประจำตอน',
      keyRole: 'แหล่งหลักปลดล็อกเนื้อเรื่อง เพชร หีบดาว & Form Catalyst',
      rewardItems: ['gem', 'gold', 'exp', 'coreCrystal', 'formCatalyst', 'relic'],
      statusText: `สะสมดาวรวม ${storyStarsEarned}/216 ★`,
      accentColor: 'text-amber-300',
      icon: BookOpen,
    },
    {
      id: 'CRISIS',
      num: '02',
      title: 'Rider Crisis',
      thTitle: 'ภารกิจวิกฤต',
      summary: 'Training, Material, Equipment และ Skill Trial (Auto Farm ×3 จำกัด 3 ครั้ง/วัน)',
      keyRole: 'ฟาร์มวัสดุอัปเลเวล สกิล และตีบวกหลักประจำวัน',
      rewardItems: ['gold', 'exp', 'coreCrystal', 'skillModule', 'gearAlloy', 'relic'],
      statusText: `เคลียร์แล้ว ${crisisClearedCount} ภารกิจ`,
      accentColor: 'text-orange-300',
      icon: ShieldAlert,
    },
    {
      id: 'BASE',
      num: '03',
      title: 'Rider Base',
      thTitle: 'ฐานบัญชาการ',
      summary: 'อัปเกรด 6 อาคาร วิจัยบัฟถาวรทั้งทีม คราฟต์เกียร์ SR–UR และเก็บผลผลิตออฟไลน์',
      keyRole: 'จำเป็นสำหรับบัฟ ATK/HP/DEF/SPD ถาวรทั้งบัญชี',
      rewardItems: ['gold', 'exp', 'researchData', 'baseEnergy', 'gearAlloy'],
      statusText: `ฐาน Lv.${save.base.buildings.commandCenter} · รอเก็บ +${prod.gold}G`,
      accentColor: 'text-emerald-300',
      icon: Building2,
    },
    {
      id: 'RAID',
      num: '04',
      title: 'Rider Raid',
      thTitle: 'ศึกบอส Evolto',
      summary: 'ปะทะบอส Evolto และ Ohma Zi-O ระดับ Endgame และร่วมตี World Boss ทั้งเซิร์ฟเวอร์',
      keyRole: 'แหล่งเดียวที่ดรอป Relic เซต SECRET & UR ระดับท็อป',
      rewardItems: ['raidCoin', 'coreCrystal', 'skillModule', 'relic'],
      statusText: `Best ${Math.max(save.raid.dailyBestScore, save.raid.weeklyBestScore, save.raid.seasonBestScore).toLocaleString()}`,
      accentColor: 'text-rose-300',
      icon: Flame,
    },
    {
      id: 'ARENA',
      num: '05',
      title: 'Rider Arena',
      thTitle: 'สนามประลอง',
      summary: 'จัดทีมรุกและรับ 3v3 ไต่แรงก์ Bronze → Champion ชิงรางวัลซีซันและกรอบโปรไฟล์',
      keyRole: 'ชิงเพชรซีซัน แต้มประลอง และของรางวัลPvP',
      rewardItems: ['arenaPoint', 'gemCluster'],
      statusText: `${arenaLeague.league} · ${save.arena.rating} pts`,
      accentColor: 'text-orange-300',
      icon: Swords,
    },
    {
      id: 'CHESS',
      num: '06',
      title: 'Rider Chess',
      thTitle: 'ออโต้แบตเทิล',
      summary: 'จัดหมากไรเดอร์บนกระดาน 6 เหลี่ยม ผสมดาว 1★→3★ เปิด Synergy และหลอม Driver Key',
      keyRole: 'ล่า Gems, Core Crystal และ Hyper Gashat ลับ',
      rewardItems: ['gem', 'gold', 'coreCrystal', 'chessPoints', 'commanderExp'],
      statusText:
        (save.riderChess?.matchesPlayed || 0) > 0
          ? `Best #${save.riderChess?.bestPlacement} · ชนะ ${save.riderChess?.wins || 0}`
          : 'พร้อมเล่นทันที',
      accentColor: 'text-yellow-300',
      icon: Crown,
    },
    {
      id: 'TOWER',
      num: '07',
      title: 'Rider Tower',
      thTitle: 'หอคอยไรเดอร์',
      summary: 'ไต่หอคอย 100 ชั้น ทุก 10 ชั้นพบบอสใหญ่พร้อมร้านแลก Form Catalyst เฉพาะโหมด',
      keyRole: 'ร้านหลักแลก Hyper Form Catalyst ปลดล็อกร่างสุดยอด',
      rewardItems: ['towerMedal', 'gem', 'coreCrystal', 'formCatalyst'],
      statusText: `สูงสุดชั้น ${save.tower.highestFloor}/100`,
      accentColor: 'text-amber-300',
      icon: Castle,
    },
    {
      id: 'DIMENSION',
      num: '08',
      title: 'Rider Dimension',
      thTitle: 'สำรวจมิติ',
      summary: 'แผนที่สุ่ม 5 ขั้นตอน เลือกเส้นทางสู้ ร้านค้า ห้องสมบัติ และบอส พร้อมสะสม Blessing',
      keyRole: 'ฟาร์ม Dimension Coin แลกอุปกรณ์ระดับสูง & Driver Core',
      rewardItems: ['dimensionCoin', 'coreCrystal', 'gem', 'relic'],
      statusText: save.dimension.activeRun?.active
        ? `กำลังสำรวจขั้น ${save.dimension.activeRun.currentStep + 1}/5`
        : `Weekly ${save.dimension.weeklyScore.toLocaleString()} แต้ม`,
      accentColor: 'text-violet-300',
      icon: Compass,
    },
  ];

  const unlockedCards = modeCards.filter((c) => isModeUnlocked(c.id, commanderLevel));
  const lockedCards = modeCards.filter((c) => !isModeUnlocked(c.id, commanderLevel));

  const forcedDef = forcedTutorialMode ? MODE_UNLOCK_MAP[forcedTutorialMode] : null;
  const forcedStepDef = forcedDef ? forcedDef.tutorialSteps[forcedGuideStep] : null;
  const selectedUnlocked = selectedMode === 'OVERVIEW' || isModeUnlocked(selectedMode, commanderLevel);
  const lockedDef = selectedMode !== 'OVERVIEW' ? MODE_UNLOCK_MAP[selectedMode] : null;

  const openLeaderboardForMode = () => {
    soundFx.tap();
    const catMap: Partial<Record<GameModeId, OnlineLeaderboardCategory>> = {
      ARENA: 'ARENA',
      RAID: 'RAID',
      DIMENSION: 'DIMENSION',
      TOWER: 'TOWER',
      CHESS: 'CHESS',
    };
    onOpenLeaderboard?.(selectedMode !== 'OVERVIEW' ? catMap[selectedMode] || 'ARENA' : 'ARENA');
  };

  return (
    <div className="modes-root space-y-5">
      {/* Clean Two-Row Systematic Header: Mode Navigation + Unified Icon Resource Ledger */}
      <section className="modes-topbar bg-[#0B0E1A]/95 border border-white/10 overflow-hidden">
        {/* Row 1: Single-line Mode Tabs + Leaderboard CTA */}
        <div className="flex items-center justify-between gap-2 px-3 border-b border-white/10">
          <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
            {MODE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = selectedMode === tab.id;
              const isLocked = tab.id !== 'OVERVIEW' && !isModeUnlocked(tab.id, commanderLevel);
              const reqLv = tab.id !== 'OVERVIEW' ? MODE_UNLOCK_MAP[tab.id].requiredLevel : 1;
              const isForcedTarget = forcedTutorialMode === tab.id;
              const blockedByTutorial = Boolean(forcedTutorialMode && tab.id !== forcedTutorialMode);

              return (
                <button
                  key={tab.id}
                  disabled={blockedByTutorial}
                  onClick={() => {
                    if (blockedByTutorial) return;
                    soundFx.tap();
                    setSelectedMode(tab.id);
                  }}
                  className={`relative min-h-[42px] px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
                    blockedByTutorial
                      ? 'text-slate-600 opacity-45 cursor-not-allowed'
                      : active
                        ? 'text-[#FDE68A] cursor-pointer'
                        : isLocked
                          ? 'text-slate-500 hover:text-slate-300 cursor-pointer'
                          : 'text-slate-300 hover:text-white cursor-pointer'
                  }`}
                >
                  {isLocked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400/70" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{tab.shortLabel}</span>
                  {isLocked && !isForcedTarget && (
                    <span className="text-[10px] font-mono text-amber-400/75 tabular-nums">
                      Lv.{reqLv}
                    </span>
                  )}
                  {isForcedTarget && (
                    <span className="text-[10px] font-mono text-amber-300">· สอน</span>
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#D9B675]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {onOpenLeaderboard && (
            <button
              onClick={openLeaderboardForMode}
              className="shrink-0 whitespace-nowrap min-h-[34px] px-3 py-1 bg-[#161B2E] hover:bg-[#1E2540] border border-[#D9B675]/40 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">อันดับออนไลน์</span>
            </button>
          )}
        </div>

        {/* Row 2: Unboxed Icon-Driven Resource Strip (grouped logically with hairline dividers) */}
        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-xs font-mono bg-[#080B14]/70">
          {/* Group A: Commander Level & Progress */}
          <div className="flex items-center gap-2 shrink-0">
            <ItemIcon id="commanderExp" size={18} />
            <span className="text-amber-300 font-bold tabular-nums whitespace-nowrap">
              LV {commanderLevel}
            </span>
            <div className="w-20 sm:w-24 h-1.5 bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                style={{ width: `${cmdPct}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
              {commanderProgress.currentLevelExp.toLocaleString()}/
              {commanderProgress.nextLevelExp.toLocaleString()}
            </span>
          </div>

          {/* Group B: Mode Coins & Materials with Real Icons */}
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px]">
            <ItemAmount id="dimensionCoin" amount={save.dimensionCoins} size={17} />
            <ItemAmount id="raidCoin" amount={save.raidCoins} size={17} />
            <ItemAmount id="towerMedal" amount={save.towerMedals} size={17} />
            <ItemAmount id="arenaPoint" amount={save.arenaPoints} size={17} />

            <span aria-hidden="true" className="hidden sm:inline-block w-px h-3.5 bg-white/15" />

            <ItemAmount id="researchData" amount={save.researchData} size={17} />
            <ItemAmount id="baseEnergy" amount={save.baseEnergy} size={17} />

            <span aria-hidden="true" className="hidden sm:inline-block w-px h-3.5 bg-white/15" />

            <ItemAmount id="coreCrystal" amount={save.materials.coreCrystal} size={17} />
            <ItemAmount id="skillModule" amount={save.materials.skillModule} size={17} />
            <ItemAmount id="gearAlloy" amount={save.materials.gearAlloy} size={17} />
            {(save.materials.formCatalyst || 0) > 0 && (
              <ItemAmount id="formCatalyst" amount={save.materials.formCatalyst || 0} size={17} />
            )}
          </div>
        </div>
      </section>

      {/* FORCED MODE TUTORIAL COACH PANEL */}
      {forcedTutorialMode && selectedMode === forcedTutorialMode && forcedDef && forcedStepDef && (
        <section className="bg-[#12162A] border border-amber-400/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                สอนโหมดใหม่ · ปลดล็อกที่ LV {forcedDef.requiredLevel}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-200 tabular-nums">
              <span>ขั้นตอน {forcedGuideStep + 1}/2</span>
              <span className="text-slate-500">·</span>
              <ItemAmount id="gem" amount={`+${forcedDef.rewardGems}`} size={15} />
            </div>
          </div>

          <div className="space-y-1.5">
            <h3
              className="text-base sm:text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {forcedDef.title} ({forcedDef.thTitle}) — {forcedStepDef.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{forcedStepDef.body}</p>
            <p className="text-xs text-cyan-200 pt-1">
              คำแนะนำ: {forcedStepDef.highlightHint}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <span className="text-[11px] text-slate-400">
              อ่านคำแนะนำให้ครบ 2 ขั้นตอนเพื่อเปิดใช้งานโหมด
            </span>
            {forcedGuideStep === 0 ? (
              <button
                onClick={() => {
                  soundFx.tap();
                  onAdvanceTutorialStep?.();
                }}
                className="min-h-[40px] px-4 py-2 bg-[#D9B675] hover:brightness-105 text-[#090B14] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>ขั้นตอนถัดไป (1/2)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => {
                  soundFx.buff();
                  onCompleteTutorial?.(forcedTutorialMode);
                }}
                className="min-h-[40px] px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#06120E] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>เปิดใช้งานโหมด (+{forcedDef.rewardGems} Gems)</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Active Mode Content: OVERVIEW */}
      {selectedMode === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Featured Core Mode: Infinite Idle Battle */}
          {onGoToBattle && (
            <section
              aria-label="Infinite Idle Battle Mode"
              className="relative overflow-hidden border-2 border-orange-400/65 bg-[#080E1E] shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
            >
              <div className="absolute inset-0 pointer-events-none">
                <img
                  src={modeInfiniteBanner}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#050A16]/95 via-[#070E20]/80 to-[#060B18]/65" />
              </div>

              <div className="relative z-10 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-orange-500/20 border border-orange-400/60 text-[10px] font-mono font-bold text-orange-300 uppercase">
                      <InfinityIcon className="w-3.5 h-3.5" />
                      IDLE / INFINITE BATTLE
                    </span>
                    <span className="text-[11px] font-mono text-emerald-300">
                      เปิดตลอดเวลา
                    </span>
                    <span className="text-[11px] font-mono text-amber-200 tabular-nums">
                      ชั้นปัจจุบัน FL {infiniteFloor} · Best FL {infiniteBestFloor}
                    </span>
                  </div>

                  <h2
                    className="text-lg sm:text-2xl font-bold text-white tracking-wide"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Infinite Idle Battle · ตะลุยด่านไม่สิ้นสุด
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    ต่อสู้ต่อเนื่องไต่ชั้นไร้ขีดจำกัด ·{' '}
                    <span className="text-rose-300 font-semibold">
                      {infiniteBossIn === 0
                        ? 'ชั้นนี้คือชั้นบอส!'
                        : `อีก ${infiniteBossIn} ชั้นพบบอส`}
                    </span>{' '}
                    (หากแพ้จะรีเซ็ตกลับชั้น 1 โดยสถิติ Best Floor ยังคงอยู่)
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-[10.5px] font-mono text-slate-300">รางวัล:</span>
                    {(['commanderExp', 'exp', 'gold', 'gem'] as ItemIconId[]).map((itemId) => (
                      <ItemIcon key={itemId} id={itemId} size={20} />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      onGoToBattle();
                    }}
                    className="min-h-[46px] px-6 py-2.5 bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 hover:brightness-110 text-[#090B14] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all whitespace-nowrap"
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>เข้าสู่ Infinite Battle</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  {onOpenLeaderboard && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        onOpenLeaderboard('INFINITE');
                      }}
                      className="min-h-[34px] px-3 py-1 bg-[#0C1428]/90 hover:bg-[#172446] border border-amber-400/40 text-amber-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-300" />
                      <span>อันดับ Infinite</span>
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Unlocked / Playable Modes */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2 px-0.5">
              <h2
                className="text-sm sm:text-base font-bold text-[#F1EDE4]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                โหมดที่เปิดให้เล่น ({unlockedCards.length}/{modeCards.length})
              </h2>
              <span className="text-xs text-slate-400">เลือกโหมดเพื่อเข้าเล่น</span>
            </div>

            <div className="modes-overview-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {unlockedCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.id}
                    className="modes-mode-card bg-[#0B0E1A]/95 border border-white/12 hover:border-[#D9B675]/60 p-4 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-[#141A30] border border-white/10 flex items-center justify-center shrink-0">
                          <Icon className={`w-5 h-5 ${card.accentColor}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-slate-400">
                              {card.num} · {card.thTitle}
                            </span>
                            <span className="text-[11px] font-mono text-emerald-400 shrink-0">
                              เปิดแล้ว
                            </span>
                          </div>
                          <h3
                            className="text-base font-bold text-[#F1EDE4] truncate mt-0.5"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {card.title}
                          </h3>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {card.summary}
                      </p>

                      <div className="bg-amber-950/35 border border-amber-400/25 px-2.5 py-1.5 text-[10.5px] font-mono text-amber-200 leading-snug">
                        ★ สำคัญ: {card.keyRole}
                      </div>

                      <div className="text-[11px] font-mono text-sky-300 tabular-nums">
                        {card.statusText}
                      </div>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/10">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400 shrink-0">รางวัล</span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {card.rewardItems.map((itemId) => (
                            <ItemIcon key={itemId} id={itemId} size={20} />
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          soundFx.tap();
                          setSelectedMode(card.id);
                        }}
                        className="w-full min-h-[40px] px-4 py-2 bg-[#D9B675] hover:bg-[#E7C98A] text-[#090B14] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>เข้าสู่ {card.title}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Locked Modes (cleanly separated so unlocked modes aren't cluttered) */}
          {lockedCards.length > 0 && (
            <section className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-baseline justify-between gap-2 px-0.5">
                <h2 className="text-sm font-semibold text-slate-300 inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-400/80" />
                  <span>โหมดที่จะปลดล็อกตามระดับ ({lockedCards.length})</span>
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  ปัจจุบัน LV {commanderLevel}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {lockedCards.map((card) => {
                  const unlockDef = MODE_UNLOCK_MAP[card.id];
                  const reqExp = getTotalCommanderExpForLevel(unlockDef.requiredLevel);
                  const expLeft = Math.max(0, reqExp - effectiveCmdExp);
                  const expPct = reqExp > 0 ? Math.min(100, Math.round((effectiveCmdExp / reqExp) * 100)) : 100;

                  return (
                    <div
                      key={card.id}
                      className="bg-[#080B14]/85 border border-white/8 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Lock className="w-4 h-4 text-amber-400/75 shrink-0" />
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-200 truncate">
                                {card.num}. {card.title}
                              </h3>
                              <div className="text-[11px] text-slate-400">{card.thTitle}</div>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono text-amber-300 tabular-nums shrink-0">
                            Lv.{unlockDef.requiredLevel}
                          </span>
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                          {card.summary}
                        </p>

                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                            <span>ความคืบหน้า Lv.{commanderLevel}/{unlockDef.requiredLevel}</span>
                            <span>อีก {expLeft.toLocaleString()} EXP</span>
                          </div>
                          <div className="w-full h-1 bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-amber-400/80"
                              style={{ width: `${expPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/8">
                        <div className="flex items-center gap-1.5">
                          {card.rewardItems.map((itemId) => (
                            <ItemIcon key={itemId} id={itemId} size={18} className="opacity-75" />
                          ))}
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                          ปลดล็อก Lv.{unlockDef.requiredLevel}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* LOCKED MODE GATE SCREEN */}
      {selectedMode !== 'OVERVIEW' && !selectedUnlocked && lockedDef && (
        <section className="bg-[#0B0E1A] border border-amber-500/35 p-6 sm:p-8 text-center max-w-lg mx-auto space-y-4">
          <div className="w-12 h-12 mx-auto bg-[#151A30] border border-amber-400/40 flex items-center justify-center">
            <Lock className="w-6 h-6 text-amber-300" />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-amber-300">
              ยังไม่ปลดล็อก · ต้องการ LV {lockedDef.requiredLevel}
            </div>
            <h3
              className="text-xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {lockedDef.title} ({lockedDef.thTitle})
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              ต้องการอีก{' '}
              <strong className="text-cyan-300 tabular-nums">
                {Math.max(
                  0,
                  getTotalCommanderExpForLevel(lockedDef.requiredLevel) - effectiveCmdExp
                ).toLocaleString()}
              </strong>{' '}
              Rank EXP เพื่อปลดล็อกและรับโบนัส{' '}
              <ItemAmount id="gem" amount={`+${lockedDef.rewardGems}`} size={15} className="inline-flex align-middle" />
            </p>
          </div>

          <div className="w-full max-w-sm mx-auto space-y-1.5 pt-1">
            <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
              <span>Commander EXP</span>
              <span className="text-amber-300">
                LV {commanderLevel}/{lockedDef.requiredLevel}
              </span>
            </div>
            <div className="w-full h-1.5 bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-300"
                style={{
                  width: `${
                    getTotalCommanderExpForLevel(lockedDef.requiredLevel) > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (effectiveCmdExp / getTotalCommanderExpForLevel(lockedDef.requiredLevel)) *
                              100
                          )
                        )
                      : 100
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              onClick={() => {
                soundFx.tap();
                setSelectedMode('OVERVIEW');
              }}
              className="min-h-[40px] px-4 py-2 bg-[#161C30] hover:bg-[#212945] text-slate-200 font-semibold text-xs cursor-pointer"
            >
              กลับหน้าศูนย์รวม
            </button>
            {onGoToBattle && (
              <button
                onClick={() => {
                  soundFx.tap();
                  onGoToBattle();
                }}
                className="min-h-[40px] px-5 py-2 bg-[#D9B675] hover:bg-[#E7C98A] text-[#090B14] font-bold text-xs cursor-pointer"
              >
                ไปลุย Infinite Mode
              </button>
            )}
          </div>
        </section>
      )}

      {selectedMode === 'STORY' && selectedUnlocked && (
        <div className="modes-subview">
          <StoryModeView
            save={save}
            onUpdateSave={onUpdateSave}
            onLaunchBattle={onLaunchBattle}
            onGoToTeam={onGoToTeam}
          />
        </div>
      )}

      {selectedMode === 'DIMENSION' && selectedUnlocked && (
        <div className="modes-subview">
          <DimensionView
            save={save}
            authSession={authSession}
            onUpdateSave={onUpdateSave}
            onLaunchBattle={onLaunchBattle}
            onGoToTeam={onGoToTeam}
          />
        </div>
      )}

      {selectedMode === 'CRISIS' && selectedUnlocked && (
        <div className="modes-subview">
          <CrisisView
            save={save}
            onUpdateSave={onUpdateSave}
            onLaunchBattle={onLaunchBattle}
            onGoToTeam={onGoToTeam}
          />
        </div>
      )}

      {selectedMode === 'RAID' && selectedUnlocked && (
        <div className="modes-subview">
          <RaidView
            save={save}
            authSession={authSession}
            onUpdateSave={onUpdateSave}
            onLaunchBattle={onLaunchBattle}
            onGoToTeam={onGoToTeam}
          />
        </div>
      )}

      {selectedMode === 'TOWER' && selectedUnlocked && (
        <div className="modes-subview">
          <TowerView
            save={save}
            authSession={authSession}
            onUpdateSave={onUpdateSave}
            onLaunchBattle={onLaunchBattle}
            onGoToTeam={onGoToTeam}
          />
        </div>
      )}

      {selectedMode === 'BASE' && selectedUnlocked && (
        <div className="modes-subview">
          <BaseView save={save} onUpdateSave={onUpdateSave} />
        </div>
      )}

      {selectedMode === 'CHESS' && selectedUnlocked && (
        <div className="modes-subview">
          <RiderChessView save={save} onUpdateSave={onUpdateSave} />
        </div>
      )}

      {selectedMode === 'ARENA' && selectedUnlocked && (
        <div className="modes-subview">
          <ArenaView
            save={save}
            authSession={authSession}
            onUpdateSave={onUpdateSave}
            onLaunchBattle={onLaunchBattle}
            onGoToTeam={onGoToTeam}
            onOpenAuthModal={onOpenAuthModal}
          />
        </div>
      )}
    </div>
  );
};

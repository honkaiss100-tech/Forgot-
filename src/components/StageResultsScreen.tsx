import React from 'react';
import {
  Award,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Gem,
  Infinity as InfinityIcon,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { RELIC_SET_MAP, RELIC_STAT_LABELS, formatRelicStatValue } from '../data/relics';
import { CharacterDefinition, EquipmentItem, RiderFormMode, StageDefinition } from '../types/game';
import { PixelSprite } from './PixelSprite';
import { RelicIcon } from './RelicIcon';

export interface SquadBattleReport {
  uid: string;
  name: string;
  charDef?: CharacterDefinition;
  formMode?: RiderFormMode;
  level: number;
  customImageUrl?: string;
  hp: number;
  maxHp: number;
  damageDealt: number;
  healingDone: number;
  isMvp: boolean;
}

export interface BattleResultSummary {
  outcome: 'VICTORY' | 'DEFEAT';
  stage: StageDefinition;
  floorNumber: number;
  bestFloor: number;
  stars: 0 | 1 | 2 | 3;
  rank: 'S' | 'A' | 'B' | 'F';
  wavesCleared: number;
  elapsedSec: number;
  totalDamageDealt: number;
  expGained: number;
  goldGained: number;
  gemsGained: number;
  droppedItem: EquipmentItem | null;
  squadReports: SquadBattleReport[];
}

interface StageResultsScreenProps {
  summary: BattleResultSummary;
  nextStage: StageDefinition;
  teamPower: number;
  autoNextEnabled: boolean;
  autoAdvanceSec: number | null;
  onNextStage: () => void;
  onRestartFloorOne: () => void;
  onGoToTeam: () => void;
  onGoToHeroes?: () => void;
  onToggleAutoNext: () => void;
  onCancelAutoAdvance: () => void;
}

const RARITY_CARD_STYLE: Record<EquipmentItem['rarity'], string> = {
  SECRET: 'border-fuchsia-400 bg-fuchsia-950/45 text-fuchsia-200',
  UR: 'border-amber-400 bg-amber-950/35 text-amber-200',
  SSR: 'border-violet-400 bg-violet-950/35 text-violet-200',
  SR: 'border-sky-400 bg-sky-950/35 text-sky-200',
  R: 'border-slate-400 bg-slate-900/60 text-slate-200',
};

export const StageResultsScreen: React.FC<StageResultsScreenProps> = ({
  summary,
  nextStage,
  teamPower,
  autoNextEnabled,
  autoAdvanceSec,
  onNextStage,
  onRestartFloorOne,
  onGoToTeam,
  onGoToHeroes,
  onToggleAutoNext,
  onCancelAutoAdvance,
}) => {
  const isVictory = summary.outcome === 'VICTORY';
  const maxSquadDmg = Math.max(1, ...summary.squadReports.map((r) => r.damageDealt));

  const starHint =
    summary.stars === 3
      ? 'รอดครบทีมและปิดฉากรวดเร็ว'
      : summary.stars === 2
        ? 'ผ่านชั้นสำเร็จพร้อมความเสียหายปานกลาง'
        : isVictory
          ? 'ผ่านชั้นสำเร็จ'
          : 'สิ้นสุดรอบ · กลับไปเริ่มใหม่ที่ Floor 1';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Infinite Floor Complete' : 'Infinite Run Ended'}
      className="absolute inset-0 z-40 bg-[#05070E]/82 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
    >
      <div className="w-full max-w-2xl max-h-[94dvh] bg-[#101424] border-2 border-[#D9B675] shadow-[0_24px_64px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden">
        {/* Top Banner Header */}
        <div
          className={`compact-modal-header px-3 sm:px-6 py-2.5 sm:py-4 border-b border-white/12 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0 ${
            isVictory
              ? 'bg-gradient-to-r from-[#2A1D0B] via-[#1B172E] to-[#121933]'
              : 'bg-gradient-to-r from-[#2D0E16] via-[#1C1224] to-[#111526]'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div
              className={`w-9 h-9 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center border-2 ${
                isVictory
                  ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                  : 'bg-rose-500/15 border-rose-400 text-rose-300'
              }`}
            >
              {isVictory ? <Trophy className="w-5 h-5 sm:w-6 sm:h-6" /> : <Skull className="w-5 h-5 sm:w-6 sm:h-6" />}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-mono">
                <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                  <InfinityIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>INFINITE MODE</span>
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className={isVictory ? 'text-amber-300 font-bold' : 'text-rose-300 font-bold'}>
                  {isVictory ? `FLOOR ${summary.floorNumber} CLEAR` : `DEFEATED AT FLOOR ${summary.floorNumber}`}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-emerald-300 font-bold tabular-nums">
                  BEST FL {summary.bestFloor}
                </span>
              </div>
              <h2
                className="text-base sm:text-2xl font-bold tracking-wide text-white truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isVictory ? 'LEVEL COMPLETE' : 'RUN ENDED'}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">{summary.stage.name}</p>
            </div>
          </div>

          {/* Rank & Star Rating */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 bg-[#090C16]/85 border border-white/10 px-2.5 sm:px-3 py-1 sm:py-2">
            <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`${summary.stars} out of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                    idx <= summary.stars
                      ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]'
                      : 'text-slate-700 fill-slate-800'
                  }`}
                />
              ))}
            </div>
            <div className="h-6 sm:h-7 w-px bg-white/10" />
            <div className="text-center">
              <div className="text-[8.5px] sm:text-[9px] font-mono text-slate-400">RANK</div>
              <div
                className={`text-sm sm:text-lg font-bold leading-none ${
                  summary.rank === 'S'
                    ? 'text-amber-300'
                    : summary.rank === 'A'
                      ? 'text-sky-300'
                      : summary.rank === 'B'
                        ? 'text-emerald-300'
                        : 'text-rose-400'
                }`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {summary.rank}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="compact-modal-body flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-2.5 sm:space-y-4">
          {/* Combat Metrics Strip */}
          <div className="grid grid-cols-3 gap-2 text-center bg-[#0B0E1A] border border-white/10 p-2.5">
            <div>
              <div className="text-[10px] font-mono text-slate-400 inline-flex items-center justify-center gap-1">
                <Swords className="w-3 h-3 text-rose-300" />
                <span>DAMAGE</span>
              </div>
              <div className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">
                {summary.totalDamageDealt.toLocaleString()}
              </div>
            </div>
            <div className="border-x border-white/10">
              <div className="text-[10px] font-mono text-slate-400 inline-flex items-center justify-center gap-1">
                <Award className="w-3 h-3 text-sky-300" />
                <span>WAVES</span>
              </div>
              <div className="text-sm font-mono font-bold text-sky-300 tabular-nums mt-0.5">
                {summary.wavesCleared}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-slate-400 inline-flex items-center justify-center gap-1">
                <Clock className="w-3 h-3 text-amber-300" />
                <span>TIME</span>
              </div>
              <div className="text-sm font-mono font-bold text-amber-300 tabular-nums mt-0.5">
                {summary.elapsedSec}s
              </div>
            </div>
          </div>

          {/* Squad Performance & MVP */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
              <span className="font-bold text-[#FDE68A]">SQUAD PERFORMANCE</span>
              <span className="text-slate-400">{starHint}</span>
            </div>

            <div className="results-squad-grid grid grid-cols-1 sm:grid-cols-3 gap-2">
              {summary.squadReports.map((hero) => {
                const hpPct = hero.maxHp > 0 ? Math.max(0, Math.round((hero.hp / hero.maxHp) * 100)) : 0;
                const dmgSharePct =
                  summary.totalDamageDealt > 0
                    ? Math.round((hero.damageDealt / summary.totalDamageDealt) * 100)
                    : 0;
                const barWidth = Math.round((hero.damageDealt / maxSquadDmg) * 100);
                const isKo = hero.hp <= 0;

                return (
                  <div
                    key={hero.uid}
                    className={`results-squad-card p-2 sm:p-2.5 border flex sm:flex-col items-center sm:items-stretch gap-2 sm:gap-2.5 ${
                      hero.isMvp && isVictory
                        ? 'bg-[#181B33] border-amber-400/80'
                        : 'bg-[#12172A] border-white/10'
                    } ${isKo ? 'opacity-65' : ''}`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-none">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 bg-[#090C16] border border-white/10 flex items-center justify-center overflow-hidden">
                        <PixelSprite
                          character={hero.charDef}
                          mode="BATTLE"
                          anim={isVictory && !isKo ? 'VICTORY' : 'IDLE'}
                          size={44}
                          formMode={hero.formMode || 'BASE'}
                          customImageUrl={hero.customImageUrl}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-white truncate">{hero.name}</span>
                          {hero.isMvp && isVictory && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-amber-300 shrink-0">
                              <Crown className="w-3 h-3" /> MVP
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                          LV {hero.level} · {isKo ? 'KO' : `HP ${hpPct}%`}
                        </div>
                        <div className="h-1.5 bg-[#080A12] border border-white/10 mt-1 overflow-hidden">
                          <div
                            className={`h-full ${isKo ? 'bg-rose-500' : 'bg-emerald-500'}`}
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="w-28 sm:w-full shrink-0 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                        <span className="text-slate-400">DMG</span>
                        <span className="text-amber-200 font-bold">
                          {hero.damageDealt.toLocaleString()} ({dmgSharePct}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#080A12] border border-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-rose-500"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rewards & Loot OR Defeat Restart Summary */}
          {isVictory ? (
            <div className="space-y-2.5">
              <div className="text-[11px] font-mono font-bold text-[#FDE68A]">REWARDS ACQUIRED</div>
              <div className="grid grid-cols-3 gap-2 bg-[#0B0E1A] border border-white/10 p-3 text-center">
                <div>
                  <div className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-sky-300" />
                    <span>EXP POOL</span>
                  </div>
                  <div className="text-base font-mono tabular-nums font-bold text-sky-300 mt-0.5">
                    +{summary.expGained.toLocaleString()}
                  </div>
                </div>
                <div className="border-x border-white/10">
                  <div className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                    <Coins className="w-3 h-3 text-amber-300" />
                    <span>GOLD</span>
                  </div>
                  <div className="text-base font-mono tabular-nums font-bold text-amber-300 mt-0.5">
                    +{summary.goldGained.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                    <Gem className="w-3 h-3 text-rose-300" />
                    <span>GEMS</span>
                  </div>
                  <div className="text-base font-mono tabular-nums font-bold text-rose-300 mt-0.5">
                    +{summary.gemsGained.toLocaleString()}
                  </div>
                </div>
              </div>

              {summary.droppedItem && (
                <div
                  className={`border p-3 flex flex-wrap items-center justify-between gap-2 ${
                    RARITY_CARD_STYLE[summary.droppedItem.rarity]
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <RelicIcon item={summary.droppedItem} size={42} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        RELIC DROP: {summary.droppedItem.name} (+{summary.droppedItem.level ?? 0})
                      </div>
                      <div className="text-[10px] font-mono opacity-85">
                        {summary.droppedItem.rarity} ·{' '}
                        {summary.droppedItem.setId ? RELIC_SET_MAP[summary.droppedItem.setId]?.name : summary.droppedItem.slot.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums">
                    {summary.droppedItem.mainStat && (
                      <span className="font-bold">
                        {RELIC_STAT_LABELS[summary.droppedItem.mainStat.key].label}{' '}
                        {formatRelicStatValue(summary.droppedItem.mainStat)}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#181220] border border-rose-500/40 p-3.5 text-left space-y-1.5">
              <div className="text-xs font-bold text-rose-300">
                รอบ Infinite Mode จบลงที่ Floor {summary.floorNumber} · สถิติสูงสุด Floor {summary.bestFloor}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                ทีมปัจจุบันมีพลัง <strong className="text-amber-300 font-mono tabular-nums">{teamPower.toLocaleString()}</strong> · สามารถอัปเกรด Rider หรือปรับทีมได้ตลอดเวลา และเมื่อเริ่มใหม่จะกลับมาลุยจาก <strong className="text-cyan-300">Floor 1</strong> เพื่อไต่อันดับอีกครั้ง!
              </p>
            </div>
          )}

          {/* Next Infinite Floor Preview Banner */}
          {isVictory && (
            <div className="bg-[#0D1426] border border-emerald-500/40 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-mono text-emerald-300 font-bold">
                  NEXT INFINITE FLOOR {nextStage.isBossStage ? '· BOSS ENCOUNTER' : ''}
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  {nextStage.name}
                </div>
              </div>
              <div className="text-right font-mono text-[11px] tabular-nums shrink-0">
                <span className="text-slate-400">REC PWR </span>
                <span className={teamPower >= nextStage.recommendedPower ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                  {nextStage.recommendedPower.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {autoAdvanceSec !== null && (
            <div className="bg-[#0E111E] border border-[#2C3352] px-3 py-2 flex items-center justify-between gap-2 text-xs font-mono text-emerald-300">
              <span>
                {isVictory
                  ? `กำลังเข้าสู่ Floor ${nextStage.id} อัตโนมัติใน ${autoAdvanceSec} วินาที...`
                  : `กำลังกลับมาเริ่มใหม่ที่ Floor 1 อัตโนมัติใน ${autoAdvanceSec} วินาที...`}
              </span>
              <button
                onClick={onCancelAutoAdvance}
                className="px-2.5 py-1 bg-[#23293D] hover:bg-[#313954] text-slate-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                หยุดนับถอยหลัง
              </button>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="compact-modal-footer px-3 sm:px-6 py-2 sm:py-3.5 bg-[#0C101E] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 sm:gap-2.5 shrink-0">
          <button
            onClick={onToggleAutoNext}
            className={`compact-modal-btn min-h-[40px] px-3 py-1.5 text-xs font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              autoNextEnabled
                ? 'bg-emerald-900/80 text-emerald-200 border-emerald-400'
                : 'bg-[#161B2E] text-slate-300 hover:text-white'
            }`}
            title="เปิด/ปิดการเล่นต่อเนื่องอัตโนมัติใน Infinite Mode"
          >
            {autoNextEnabled ? (
              <PlayCircle className="w-3.5 h-3.5 text-emerald-300" />
            ) : (
              <PauseCircle className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>Auto Idle: {autoNextEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {!isVictory && (
              <>
                <button
                  onClick={onGoToTeam}
                  className="compact-modal-btn min-h-[42px] px-3.5 py-1.5 bg-[#1E2540] hover:bg-[#293357] text-emerald-300 text-xs font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>จัดทีม</span>
                </button>
                {onGoToHeroes && (
                  <button
                    onClick={onGoToHeroes}
                    className="compact-modal-btn min-h-[42px] px-3.5 py-1.5 bg-[#1E2540] hover:bg-[#293357] text-sky-300 text-xs font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>อัปเกรด Rider</span>
                  </button>
                )}
              </>
            )}

            {isVictory ? (
              <button
                onClick={onNextStage}
                className="compact-modal-btn min-h-[42px] px-5 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-[#07110E] font-bold text-xs sm:text-sm pixel-btn inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <span>FLOOR {nextStage.id}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onRestartFloorOne}
                className="compact-modal-btn min-h-[42px] px-5 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#0B0C10] font-bold text-xs sm:text-sm pixel-btn inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <RotateCcw className="w-4 h-4" />
                <span>เริ่มใหม่ FLOOR 1</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

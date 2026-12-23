import React, { useState } from 'react';
import { CheckCircle2, Crown, KeyRound, Play, Sparkles, Trophy, Users } from 'lucide-react';
import { CHESS_COMPLETED_ITEMS, CHESS_TRAITS, CHESS_UNITS } from '../../data/riderChessData';
import { STAGE_BACKGROUNDS } from '../../data/stageBackgrounds';
import { PlayerSaveState } from '../../types/game';
import { MUTEKI_ASSETS } from '../../utils/mutekiUnlock';
import { incrementMissionProgress } from '../../utils/missionsLogic';
import { normalizeSoundSettings, soundFx } from '../../utils/soundFx';
import { ItemIcon } from '../ItemIcon';
import { ChessItemPixelIcon, ChessTraitPixelIcon } from './ChessPixelIcons';
import { RiderChessArena, RiderChessMatchResult } from './RiderChessArena';

interface RiderChessViewProps {
  save: PlayerSaveState;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
}

export const RiderChessView: React.FC<RiderChessViewProps> = ({ save, onUpdateSave }) => {
  const [arenaOpen, setArenaOpen] = useState(false);

  const stats = save.riderChess || {
    matchesPlayed: 0,
    wins: 0,
    top4: 0,
    bestPlacement: 8,
    bestStage: '1-1',
    chessPoints: 0,
    threeStarMerges: 0,
  };

  const hasMaximumGashat = (save.materials?.maximumMightyXGashat || 0) >= 1;
  const hasHyperMutekiGashat = (save.materials?.hyperMutekiGashat || 0) >= 1;

  const handleFinishMatch = (res: RiderChessMatchResult) => {
    onUpdateSave((prev) => {
      const cur = prev.riderChess || {
        matchesPlayed: 0,
        wins: 0,
        top4: 0,
        bestPlacement: 8,
        bestStage: '1-1',
        chessPoints: 0,
        threeStarMerges: 0,
      };
      const prevMaxGashat = prev.materials.maximumMightyXGashat || 0;
      const prevMutekiGashat = prev.materials.hyperMutekiGashat || 0;
      return {
        ...prev,
        gems: prev.gems + res.rewards.gems,
        gold: prev.gold + res.rewards.gold,
        commanderExp: (prev.commanderExp || 0) + res.rewards.commanderExp,
        materials: {
          ...prev.materials,
          coreCrystal: prev.materials.coreCrystal + res.rewards.coreCrystal,
          maximumMightyXGashat:
            res.gashatAwarded === 'MAXIMUM_MIGHTY_X'
              ? Math.max(1, prevMaxGashat)
              : prevMaxGashat,
          hyperMutekiGashat:
            res.gashatAwarded === 'HYPER_MUTEKI'
              ? Math.max(1, prevMutekiGashat)
              : prevMutekiGashat,
        },
        riderChess: {
          matchesPlayed: cur.matchesPlayed + 1,
          wins: cur.wins + (res.placement === 1 ? 1 : 0),
          top4: cur.top4 + (res.placement <= 4 ? 1 : 0),
          bestPlacement: Math.min(cur.bestPlacement, res.placement),
          bestStage: res.finalStage > cur.bestStage ? res.finalStage : cur.bestStage,
          chessPoints: cur.chessPoints + res.rewards.chessPoints,
          threeStarMerges: cur.threeStarMerges + res.threeStarCount,
        },
        missions: incrementMissionProgress(prev, { chess_matches: 1 }),
      };
    });
  };

  return (
    <div className="space-y-4">
      {/* Hero Launch Card */}
      <section className="relative overflow-hidden border-2 border-[#D9B675]/80 bg-[#0A0D18] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-[0_12px_30px_rgba(0,0,0,0.5)]">
        <img
          src={STAGE_BACKGROUNDS.chessColiseum}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090C18]/92 via-[#0A0E1E]/75 to-[#090C18]/45 pointer-events-none" />
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-amber-300">
            <Crown className="w-4 h-4" />
            <span>TACTICAL AUTO-BATTLER · PIXEL ARENA</span>
          </div>
          <h2
            className="text-xl sm:text-2xl font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            RIDER CHESS · ศึกวางหมากไรเดอร์ 8 ผู้เล่น
          </h2>
          <p className="text-xs sm:text-sm text-slate-100 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            จัดทีมไรเดอร์ {CHESS_UNITS.length} ตัวบนกระดาน 6 เหลี่ยม สะสมหมากซ้ำ 3 ตัวเพื่ออัปเกรด{' '}
            <strong className="text-amber-300">1★ → 2★ → 3★ (ร่าง Final Form!)</strong>{' '}
            เปิดโบนัส Synergy 9 สาย เก็บดอกเบี้ย +5G ติดตั้งชิปโอเวอร์คล็อก และหลอม{' '}
            <strong className="text-yellow-300">Driver Key</strong>!
          </p>
        </div>

        <button
          onClick={() => {
            soundFx.buff();
            setArenaOpen(true);
          }}
          className="relative z-10 min-h-[48px] px-6 py-2.5 bg-gradient-to-r from-[#FDE047] via-[#F59E0B] to-[#D97706] hover:brightness-110 text-[#090B14] font-bold text-sm pixel-btn inline-flex items-center gap-2 cursor-pointer shrink-0 shadow-[0_0_24px_rgba(245,158,11,0.45)] whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>เปิดกระดาน Rider Chess</span>
        </button>
      </section>

      {/* Player Stats Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-[#0B0E1A] border border-[#2A3555] p-3">
          <div className="text-[10px] font-mono text-slate-400">BEST PLACEMENT</div>
          <div className="text-lg font-mono font-bold text-amber-300 tabular-nums mt-0.5 flex items-center gap-1.5">
            <Trophy className="w-4 h-4" />
            {stats.matchesPlayed > 0 ? `#${stats.bestPlacement}` : '-'}
          </div>
        </div>
        <div className="bg-[#0B0E1A] border border-[#2A3555] p-3">
          <div className="text-[10px] font-mono text-slate-400">WINS / TOP 4</div>
          <div className="text-lg font-mono font-bold text-emerald-300 tabular-nums mt-0.5">
            {stats.wins} / {stats.top4}
          </div>
        </div>
        <div className="bg-[#0B0E1A] border border-[#2A3555] p-3">
          <div className="text-[10px] font-mono text-slate-400">3★ FINAL MERGES</div>
          <div className="text-lg font-mono font-bold text-fuchsia-300 tabular-nums mt-0.5 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            {stats.threeStarMerges}
          </div>
        </div>
        <div className="bg-[#0B0E1A] border border-white/12 p-3">
          <div className="text-[10px] font-mono text-slate-400">CHESS POINTS</div>
          <div className="text-lg font-mono font-bold text-yellow-300 tabular-nums mt-0.5 flex items-center gap-1.5">
            <ItemIcon id="chessPoints" size={20} />
            {stats.chessPoints.toLocaleString()}
          </div>
        </div>
      </section>

      {/* Hyper Muteki Gashat Key Items Strip */}
      <section className="bg-gradient-to-r from-[#171226] via-[#1B1330] to-[#171226] border-2 border-[#D9B675]/60 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#FFD700]" />
            <h3 className="text-xs sm:text-sm font-bold text-[#FFD700]">
              SECRET UNLOCK KEY ITEMS · HYPER MUTEKI GASHATS
            </h3>
          </div>
          <span className="text-[11px] font-mono text-amber-200/90">
            สะสมแล้ว {(hasMaximumGashat ? 1 : 0) + (hasHyperMutekiGashat ? 1 : 0)}/2 ชิ้น
          </span>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          ชนะ <strong className="text-amber-300">#1 (CHAMPION)</strong> รอบแรก → รับ{' '}
          <strong className="text-white">Maximum Mighty X Gashat</strong> · ชนะ #1 รอบที่สอง → รับ{' '}
          <strong className="text-[#FFD700]">Hyper Muteki Gashat</strong> (ใช้คู่กับ Ex-Aid Lv.100 เพื่อปลดล็อก Hyper Muteki ระดับ SECRET)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div
            className={`p-2.5 border flex items-center gap-3 ${
              hasMaximumGashat
                ? 'bg-emerald-950/35 border-emerald-400/70'
                : 'bg-[#0C0F1C] border-slate-700/80'
            }`}
          >
            <img
              src={MUTEKI_ASSETS.henshinStages.gashatMaximum}
              alt="Maximum Mighty X Gashat"
              className={`w-11 h-11 object-contain bg-black/50 p-1 border border-white/15 shrink-0 ${
                hasMaximumGashat ? '' : 'opacity-45 grayscale'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white truncate">
                  Maximum Mighty X Gashat
                </span>
                <span
                  className={`text-[10px] font-mono font-bold shrink-0 inline-flex items-center gap-1 ${
                    hasMaximumGashat ? 'text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  {hasMaximumGashat && <CheckCircle2 className="w-3 h-3" />}
                  {hasMaximumGashat ? '1/1' : '0/1'}
                </span>
              </div>
              <div className="text-[10px] text-slate-300 mt-0.5">
                ดรอปเมื่อชนะอันดับ #1 รอบแรก
              </div>
            </div>
          </div>

          <div
            className={`p-2.5 border flex items-center gap-3 ${
              hasHyperMutekiGashat
                ? 'bg-amber-950/35 border-[#FFD700]/80'
                : 'bg-[#0C0F1C] border-slate-700/80'
            }`}
          >
            <img
              src={MUTEKI_ASSETS.henshinStages.gashatMuteki}
              alt="Hyper Muteki Gashat"
              className={`w-11 h-11 object-contain bg-black/50 p-1 border border-white/15 shrink-0 ${
                hasHyperMutekiGashat ? '' : 'opacity-45 grayscale'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white truncate">
                  Hyper Muteki Gashat
                </span>
                <span
                  className={`text-[10px] font-mono font-bold shrink-0 inline-flex items-center gap-1 ${
                    hasHyperMutekiGashat ? 'text-[#FFD700]' : 'text-slate-400'
                  }`}
                >
                  {hasHyperMutekiGashat && <CheckCircle2 className="w-3 h-3" />}
                  {hasHyperMutekiGashat ? '1/1' : '0/1'}
                </span>
              </div>
              <div className="text-[10px] text-slate-300 mt-0.5">
                ดรอปเมื่อชนะอันดับ #1 รอบที่สอง
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Traits & Driver Key Quick Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <section className="bg-[#0B0E1A] border border-[#27314F] p-3.5 space-y-2">
          <h3 className="text-xs font-mono font-bold text-amber-300">
            SYNERGY TRAITS ({Object.keys(CHESS_TRAITS).length} สาย)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Object.values(CHESS_TRAITS).map((trait) => (
              <div key={trait.id} className="bg-[#11162A] border border-white/10 p-2 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold gap-1.5">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <ChessTraitPixelIcon traitId={trait.id} color={trait.accent} size={13} />
                    <span className="truncate" style={{ color: trait.accent }}>{trait.name}</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">{trait.kind}</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">{trait.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#0B0E1A] border border-[#27314F] p-3.5 space-y-2">
          <h3 className="text-xs font-mono font-bold text-yellow-300 inline-flex items-center gap-1.5">
            <ChessItemPixelIcon itemId="driver_key" size={16} />
            <span>DRIVER KEY SPECIAL FORGES</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CHESS_COMPLETED_ITEMS.filter((i) => i.isKeyCraft).map((item) => (
              <div key={item.id} className="bg-amber-950/25 border border-amber-500/40 p-2 space-y-1">
                <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                  <ChessItemPixelIcon itemId={item.id} size={16} />
                  <span className="truncate">{item.thName}</span>
                </div>
                <div className="text-[10px] text-slate-300 leading-snug">{item.desc}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {arenaOpen && (
        <RiderChessArena
          soundEnabled={save.soundEnabled}
          onToggleSound={() =>
            onUpdateSave((prev) => {
              const nextEnabled = !prev.soundEnabled;
              return {
                ...prev,
                soundEnabled: nextEnabled,
                soundSettings: normalizeSoundSettings(
                  { ...prev.soundSettings, masterEnabled: nextEnabled },
                  nextEnabled
                ),
              };
            })
          }
          hasMaximumGashat={hasMaximumGashat}
          hasHyperMutekiGashat={hasHyperMutekiGashat}
          onFinishMatch={handleFinishMatch}
          onExitArena={() => setArenaOpen(false)}
        />
      )}
    </div>
  );
};

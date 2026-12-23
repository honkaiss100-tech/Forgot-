import React, { useState } from 'react';
import { CheckCircle2, Flame, Hammer, Repeat, ShieldAlert, Swords, Zap } from 'lucide-react';
import { CRISIS_MISSIONS, DIFFICULTY_META } from '../../data/modesData';
import { formatRelicStatValue, RELIC_STAT_LABELS } from '../../data/relics';
import {
  CrisisCategory,
  CrisisMissionDefinition,
  DifficultyTier,
  PlayerSaveState,
  Rarity,
} from '../../types/game';
import { computeTeamPower, createEquipmentByRarity, getEffectiveCommanderExp } from '../../utils/gameLogic';
import { getDayKey, incrementMissionProgress } from '../../utils/missionsLogic';
import { soundFx } from '../../utils/soundFx';
import { ItemAmount, ItemIcon } from '../ItemIcon';
import { ModeBattleConfig } from '../ModeBattleModal';

interface CrisisViewProps {
  save: PlayerSaveState;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onLaunchBattle: (config: ModeBattleConfig) => void;
  onGoToTeam: () => void;
}

const CATEGORIES: Array<{ id: 'ALL' | CrisisCategory; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'ALL', label: 'ทั้งหมด', icon: Swords },
  { id: 'TRAINING', label: 'Training ฝึกฝน', icon: Zap },
  { id: 'MATERIAL', label: 'Material วัตถุดิบ', icon: Hammer },
  { id: 'EQUIPMENT', label: 'Equipment อุปกรณ์', icon: Flame },
  { id: 'SKILL_TRIAL', label: 'Skill Trial', icon: ShieldAlert },
];

export const CrisisView: React.FC<CrisisViewProps> = ({
  save,
  onUpdateSave,
  onLaunchBattle,
  onGoToTeam,
}) => {
  const [catFilter, setCatFilter] = useState<'ALL' | CrisisCategory>('ALL');
  const [difficulty, setDifficulty] = useState<DifficultyTier>('NORMAL');
  const [notice, setNotice] = useState<string | null>(null);

  const teamPower = computeTeamPower(save);
  const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  const diffMeta = DIFFICULTY_META[difficulty];

  const missions = catFilter === 'ALL' ? CRISIS_MISSIONS : CRISIS_MISSIONS.filter((m) => m.category === catFilter);

  const todayKey = getDayKey();
  const autoFarmUsedToday = save.crisis.autoFarmDate === todayKey ? save.crisis.autoFarmUsedToday || 0 : 0;
  const DAILY_AUTO_FARM_LIMIT = 3;

  const grantMissionRewards = (mission: CrisisMissionDefinition, mult: number, tier: DifficultyTier, isAutoFarm = false) => {
    const r = mission.rewards;
    const goldGain = Math.round(r.gold * mult);
    const expGain = Math.round(r.exp * mult);
    const gemGain = Math.round(r.gems * (tier === 'EXTREME' ? 1.5 : tier === 'HARD' ? 1.25 : 1));
    const coreGain = Math.round(r.coreCrystal * mult);
    const skillGain = Math.round(r.skillModule * mult);
    const alloyGain = Math.round(r.gearAlloy * mult);

    const baseChance = mission.category === 'EQUIPMENT' ? 1 : Math.max(0.6, r.equipDropChance);
    const dropChance = Math.min(1, baseChance * (tier === 'EXTREME' ? 1.25 : tier === 'HARD' ? 1.1 : 1));
    const rolledRarity: Rarity =
      tier === 'EXTREME'
        ? Math.random() < 0.15
          ? 'UR'
          : 'SSR'
        : tier === 'HARD'
          ? Math.random() < 0.25
            ? 'SSR'
            : 'SR'
          : Math.random() < 0.25
            ? 'SR'
            : 'R';
    const dropped = Math.random() < dropChance ? createEquipmentByRarity(rolledRarity) : null;

    const cmdExpGain = Math.round(
      (tier === 'EXTREME' ? 160 : tier === 'HARD' ? 115 : 80) * (mult > 2 ? 1.5 : 1)
    );

    onUpdateSave((prev) => {
      const prevCleared = prev.crisis.cleared[mission.id] || [];
      const nextCleared = prevCleared.includes(tier) ? prevCleared : [...prevCleared, tier];
      return {
        ...prev,
        gold: prev.gold + goldGain,
        expPool: prev.expPool + expGain,
        gems: prev.gems + gemGain,
        totalBattlesWon: prev.totalBattlesWon + 1,
        commanderExp: getEffectiveCommanderExp(prev) + cmdExpGain,
        materials: {
          ...prev.materials,
          coreCrystal: prev.materials.coreCrystal + coreGain,
          skillModule: prev.materials.skillModule + skillGain,
          gearAlloy: prev.materials.gearAlloy + alloyGain,
        },
        inventory: dropped ? [dropped, ...prev.inventory] : prev.inventory,
        crisis: {
          cleared: {
            ...prev.crisis.cleared,
            [mission.id]: nextCleared,
          },
          autoFarmDate: getDayKey(),
          autoFarmUsedToday:
            (prev.crisis.autoFarmDate === getDayKey() ? prev.crisis.autoFarmUsedToday || 0 : 0) +
            (isAutoFarm ? 1 : 0),
        },
        missions: incrementMissionProgress(prev, { crisis_clears: isAutoFarm ? 2 : 1 }),
      };
    });

    const statText = dropped?.mainStat
      ? ` [${RELIC_STAT_LABELS[dropped.mainStat.key].label} ${formatRelicStatValue(dropped.mainStat)}]`
      : '';
    setNotice(
      `+${goldGain} Gold · +${expGain} Rider EXP · +${cmdExpGain} Rank EXP · +${gemGain} Gems · วัสดุ (+${coreGain} Core / +${skillGain} Skill / +${alloyGain} Alloy)${
        dropped ? ` · ได้รับอุปกรณ์: ${dropped.name} (${dropped.rarity})${statText}` : ''
      }`
    );
    window.setTimeout(() => setNotice(null), 3600);
  };

  const handleFight = (mission: CrisisMissionDefinition) => {
    if (!hasTeam) {
      onGoToTeam();
      return;
    }
    soundFx.tap();
    const scaledEnemies = mission.enemies.map((e) => ({
      ...e,
      hp: Math.round(e.hp * diffMeta.statMult),
      atk: Math.round(e.atk * (1 + (diffMeta.statMult - 1) * 0.85)),
      def: Math.round(e.def * (1 + (diffMeta.statMult - 1) * 0.78)),
    }));

    onLaunchBattle({
      modeTitle: `RIDER CRISIS · ${diffMeta.label.toUpperCase()}`,
      stageTitle: `${mission.code} · ${mission.name}`,
      subtitle: mission.specialCondition,
      backgroundImage: mission.backgroundImage,
      enemies: scaledEnemies,
      startEnergyBonus: mission.category === 'SKILL_TRIAL' ? 30 : 0,
      heroAtkModPct: 0,
      onCancel: () => {},
      onFinish: ({ outcome }) => {
        if (outcome === 'VICTORY') {
          grantMissionRewards(mission, diffMeta.rewardMult, difficulty);
        }
      },
    });
  };

  const handleRepeatFarm = (mission: CrisisMissionDefinition) => {
    if (autoFarmUsedToday >= DAILY_AUTO_FARM_LIMIT) {
      setNotice(`ใช้สิทธิ์ Auto Farm ×3 ครบ ${DAILY_AUTO_FARM_LIMIT}/${DAILY_AUTO_FARM_LIMIT} ครั้งของวันนี้แล้ว — สามารถกดเข้าต่อสู้เองได้ไม่จำกัด!`);
      window.setTimeout(() => setNotice(null), 3200);
      return;
    }
    soundFx.buff();
    grantMissionRewards(mission, diffMeta.rewardMult * 2.2, difficulty, true);
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3 px-0.5 pb-2 border-b border-white/10">
        <div>
          <div className="text-[11px] font-mono text-orange-300/90">
            02 · ภารกิจฟาร์มวัสดุและอุปกรณ์
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Swords className="w-5 h-5 text-orange-400" />
            <span>Rider Crisis</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono">
          <ItemAmount id="coreCrystal" amount={save.materials.coreCrystal} showLabel size={18} />
          <ItemAmount id="skillModule" amount={save.materials.skillModule} showLabel size={18} />
          <ItemAmount id="gearAlloy" amount={save.materials.gearAlloy} showLabel size={18} />
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-950/85 border border-emerald-500/50 px-3.5 py-2 text-xs font-mono text-emerald-200">
          {notice}
        </div>
      )}

      {/* Difficulty & Category Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = catFilter === c.id;
            return (
              <button
                key={c.id}
                onClick={() => {
                  soundFx.tap();
                  setCatFilter(c.id);
                }}
                className={`min-h-[34px] px-3 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D9B675] text-[#090B14] font-bold'
                    : 'bg-[#12172A] text-slate-300 hover:bg-[#19203A] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 bg-[#0B0E1A] p-1 border border-white/10">
          {(['NORMAL', 'HARD', 'EXTREME'] as DifficultyTier[]).map((d) => (
            <button
              key={d}
              onClick={() => {
                soundFx.tap();
                setDifficulty(d);
              }}
              className={`min-h-[30px] px-3 text-xs font-mono font-bold transition-colors cursor-pointer ${
                difficulty === d ? DIFFICULTY_META[d].badge : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {DIFFICULTY_META[d].label}
            </button>
          ))}
        </div>
      </div>

      {/* Mission Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {missions.map((m) => {
          const rec = Math.round(m.recommendedPower * diffMeta.statMult);
          const isCleared = (save.crisis.cleared[m.id] || []).includes(difficulty);
          const rewardGold = Math.round(m.rewards.gold * diffMeta.rewardMult);
          const rewardExp = Math.round(m.rewards.exp * diffMeta.rewardMult);
          const rewardCore = Math.round(m.rewards.coreCrystal * diffMeta.rewardMult);
          const rewardSkill = Math.round(m.rewards.skillModule * diffMeta.rewardMult);
          const rewardAlloy = Math.round(m.rewards.gearAlloy * diffMeta.rewardMult);
          return (
            <div key={m.id} className="bg-[#0B0E1A] border border-white/12 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative h-24 bg-black border-b border-white/10 overflow-hidden">
                  <img src={m.backgroundImage} alt={m.name} className="w-full h-full object-cover pixelated opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E1A] via-[#0B0E1A]/45 to-transparent" />
                  <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-orange-300/90">
                        {m.code} · {m.category}
                      </span>
                      <h3 className="text-sm font-bold text-white truncate">{m.name}</h3>
                    </div>
                    {isCleared && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> เคลียร์แล้ว
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 space-y-2.5">
                  <p className="text-xs text-slate-300 leading-relaxed">{m.description}</p>
                  {m.specialCondition && (
                    <div className="text-[11px] text-violet-200/95 bg-violet-950/35 px-2.5 py-1.5 border border-violet-500/25">
                      เงื่อนไขพิเศษ: {m.specialCondition}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono pt-1.5 border-t border-white/8">
                    <span className={`tabular-nums ${teamPower >= rec ? 'text-emerald-300' : 'text-rose-300'}`}>
                      พลังแนะนำ {rec.toLocaleString()}
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <ItemAmount id="gold" amount={rewardGold} prefix="+" size={15} />
                      <ItemAmount id="exp" amount={rewardExp} prefix="+" size={15} />
                      {rewardCore > 0 && <ItemAmount id="coreCrystal" amount={rewardCore} prefix="+" size={15} />}
                      {rewardSkill > 0 && <ItemAmount id="skillModule" amount={rewardSkill} prefix="+" size={15} />}
                      {rewardAlloy > 0 && <ItemAmount id="gearAlloy" amount={rewardAlloy} prefix="+" size={15} />}
                      {(m.category === 'EQUIPMENT' || m.rewards.equipDropChance >= 0.5) && (
                        <ItemIcon id="relic" size={16} />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3.5 pt-0 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleFight(m)}
                  className="flex-1 min-h-[40px] px-3 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white text-xs font-bold cursor-pointer"
                >
                  {hasTeam ? `เข้าต่อสู้ (${diffMeta.label})` : 'จัดทีมก่อนสู้'}
                </button>
                {isCleared && (
                  <button
                    onClick={() => handleRepeatFarm(m)}
                    disabled={autoFarmUsedToday >= DAILY_AUTO_FARM_LIMIT}
                    className={`min-h-[40px] px-3 border text-xs font-bold inline-flex items-center gap-1.5 ${
                      autoFarmUsedToday >= DAILY_AUTO_FARM_LIMIT
                        ? 'bg-[#121622] border-white/10 text-slate-500 cursor-not-allowed'
                        : 'bg-[#16213B] hover:bg-[#1E2C4E] border-cyan-400/40 text-cyan-200 cursor-pointer'
                    }`}
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>
                      Auto Farm ({Math.max(0, DAILY_AUTO_FARM_LIMIT - autoFarmUsedToday)}/{DAILY_AUTO_FARM_LIMIT})
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};

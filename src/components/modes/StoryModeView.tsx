import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Crown,
  Gift,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Star,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { ElementIcon } from '../ElementBadge';
import {
  STORY_DAILY_REFILL_LIMIT,
  STORY_DIFFICULTY_META,
  STORY_EPISODES,
  STORY_EPISODE_MAP,
  STORY_MAX_STAMINA,
  STORY_REFILL_AMOUNT,
  STORY_REFILL_COST_GEMS,
  computeStoryStamina,
  getEpisodeStarTotals,
  getStoryStageKey,
  isStoryStageUnlocked,
  scaleStoryEnemies,
  scaleStoryRewards,
} from '../../data/storyData';
import { formatRelicStatValue, RELIC_STAT_LABELS } from '../../data/relics';
import {
  EquipmentItem,
  PlayerSaveState,
  StoryDifficulty,
  StoryEpisodeChest,
  StoryEpisodeDefinition,
  StoryStageDefinition,
  StoryStageReward,
} from '../../types/game';
import { computeTeamPower, createEquipmentByRarity, getEffectiveCommanderExp } from '../../utils/gameLogic';
import { getDayKey, incrementMissionProgress } from '../../utils/missionsLogic';
import { soundFx } from '../../utils/soundFx';
import { ItemAmount, ItemIcon } from '../ItemIcon';
import { ModeBattleConfig } from '../ModeBattleModal';
import { PixelSprite } from '../PixelSprite';

interface StoryModeViewProps {
  save: PlayerSaveState;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onLaunchBattle: (config: ModeBattleConfig) => void;
  onGoToTeam: () => void;
}

const DIFFICULTIES: StoryDifficulty[] = ['NORMAL', 'HARD', 'DARK'];

function formatRegenCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const StoryModeView: React.FC<StoryModeViewProps> = ({
  save,
  onUpdateSave,
  onLaunchBattle,
  onGoToTeam,
}) => {
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [selectedStage, setSelectedStage] = useState<StoryStageDefinition | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNowTs(Date.now()), 5000);
    return () => window.clearInterval(t);
  }, []);

  const showNotice = (msg: string, ms = 3800) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), ms);
  };

  const rawStory = save.storyMode;
  const maxStamina = rawStory?.maxStamina || STORY_MAX_STAMINA;
  const staminaInfo = computeStoryStamina(
    rawStory?.stamina ?? maxStamina,
    maxStamina,
    rawStory?.lastStaminaRegenAt ?? nowTs,
    nowTs
  );
  const stageStars = rawStory?.stageStars || {};
  const claimedChests = rawStory?.claimedChests || [];
  const selectedDifficulty: StoryDifficulty = rawStory?.selectedDifficulty || 'NORMAL';
  const selectedEpisode: StoryEpisodeDefinition =
    STORY_EPISODE_MAP[rawStory?.selectedEpisodeId || 'ep-1'] || STORY_EPISODES[0];

  const todayKey = getDayKey(new Date(nowTs));
  const dailyRefillsUsed = rawStory?.lastRefillDate === todayKey ? rawStory?.dailyRefillsUsed || 0 : 0;

  const teamPower = computeTeamPower(save);
  const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  const diffMeta = STORY_DIFFICULTY_META[selectedDifficulty];

  const starTotals = getEpisodeStarTotals(stageStars, selectedEpisode, selectedDifficulty);

  const isDifficultyUnlocked = (diff: StoryDifficulty): boolean => {
    if (diff === 'NORMAL') return true;
    const ep1 = STORY_EPISODE_MAP['ep-1'];
    if (diff === 'HARD') return ep1.stages.every((s) => (stageStars[s.id]?.NORMAL || 0) > 0);
    return ep1.stages.every((s) => (stageStars[s.id]?.HARD || 0) > 0);
  };

  const setEpisode = (epId: string) => {
    soundFx.tap();
    setSelectedStage(null);
    onUpdateSave((prev) => {
      const cur = prev.storyMode!;
      return { ...prev, storyMode: { ...cur, selectedEpisodeId: epId } };
    });
  };

  const setDifficulty = (diff: StoryDifficulty) => {
    if (!isDifficultyUnlocked(diff)) {
      soundFx.error?.();
      showNotice(
        diff === 'HARD'
          ? 'ปลดล็อกโหมด Hard เมื่อผ่านตอนที่ 1 (Normal) ครบทุกด่าน'
          : 'ปลดล็อกโหมด Dark เมื่อผ่านตอนที่ 1 (Hard) ครบทุกด่าน'
      );
      return;
    }
    soundFx.tap();
    setSelectedStage(null);
    onUpdateSave((prev) => {
      const cur = prev.storyMode!;
      return { ...prev, storyMode: { ...cur, selectedDifficulty: diff } };
    });
  };

  const handleRefillStamina = () => {
    if (dailyRefillsUsed >= STORY_DAILY_REFILL_LIMIT) {
      showNotice('ใช้โควต้าเติมพลังงานครบ 3/3 ครั้งของวันนี้แล้ว');
      return;
    }
    if (save.gems < STORY_REFILL_COST_GEMS) {
      showNotice(`Gems ไม่พอ (ต้องการ ${STORY_REFILL_COST_GEMS} Gems)`);
      return;
    }
    soundFx.buff();
    onUpdateSave((prev) => {
      const cur = prev.storyMode!;
      const reg = computeStoryStamina(cur.stamina, cur.maxStamina, cur.lastStaminaRegenAt, Date.now());
      const curToday = getDayKey();
      const used = cur.lastRefillDate === curToday ? cur.dailyRefillsUsed : 0;
      if (prev.gems < STORY_REFILL_COST_GEMS || used >= STORY_DAILY_REFILL_LIMIT) return prev;
      return {
        ...prev,
        gems: prev.gems - STORY_REFILL_COST_GEMS,
        storyMode: {
          ...cur,
          stamina: Math.min(cur.maxStamina + 30, reg.stamina + STORY_REFILL_AMOUNT),
          lastStaminaRegenAt: reg.lastStaminaRegenAt,
          dailyRefillsUsed: used + 1,
          lastRefillDate: curToday,
        },
      };
    });
    showNotice(`เติมพลังงานสำเร็จ +${STORY_REFILL_AMOUNT} Energy!`);
  };

  const handleClaimChest = (chest: StoryEpisodeChest) => {
    const key = getStoryStageKey(selectedEpisode.id, selectedDifficulty, chest.id);
    if (claimedChests.includes(key) || starTotals.earned < chest.starsRequired) return;
    soundFx.victory();

    const r = chest.rewards;
    const diffMult = selectedDifficulty === 'DARK' ? 1.8 : selectedDifficulty === 'HARD' ? 1.35 : 1;
    const gemsGain = Math.round(r.gems * diffMult);
    const goldGain = Math.round(r.gold * diffMult);
    const expGain = Math.round((r.exp || 0) * diffMult);
    const coreGain = Math.round((r.coreCrystal || 0) * diffMult);
    const skillGain = Math.round((r.skillModule || 0) * diffMult);
    const alloyGain = Math.round((r.gearAlloy || 0) * diffMult);
    const remainsGain = Math.round((r.relicRemains || 0) * diffMult);
    const catalystGain = r.formCatalyst || 0;
    const resinGain = r.selfModelingResin || 0;
    const droppedRelic = r.relicRarity ? createEquipmentByRarity(r.relicRarity) : null;

    onUpdateSave((prev) => {
      const cur = prev.storyMode!;
      if (cur.claimedChests.includes(key)) return prev;
      return {
        ...prev,
        gems: prev.gems + gemsGain,
        gold: prev.gold + goldGain,
        expPool: prev.expPool + expGain,
        materials: {
          ...prev.materials,
          coreCrystal: prev.materials.coreCrystal + coreGain,
          skillModule: prev.materials.skillModule + skillGain,
          gearAlloy: prev.materials.gearAlloy + alloyGain,
          relicRemains: (prev.materials.relicRemains || 0) + remainsGain,
          formCatalyst: (prev.materials.formCatalyst || 0) + catalystGain,
          selfModelingResin: (prev.materials.selfModelingResin || 0) + resinGain,
        },
        inventory: droppedRelic ? [droppedRelic, ...prev.inventory] : prev.inventory,
        storyMode: {
          ...cur,
          claimedChests: [...cur.claimedChests, key],
        },
      };
    });

    showNotice(
      `เปิดหีบ ${chest.label} (${selectedEpisode.title} · ${diffMeta.label})! +${gemsGain} Gems · +${goldGain.toLocaleString()} Gold${
        catalystGain > 0 ? ` · +${catalystGain} Form Catalyst` : ''
      }${resinGain > 0 ? ` · +${resinGain} Driver Core` : ''}${
        droppedRelic ? ` · ${droppedRelic.name} (${droppedRelic.rarity})` : ''
      }`,
      4600
    );
  };

  const handleLaunchStage = (stage: StoryStageDefinition) => {
    if (!hasTeam) {
      onGoToTeam();
      return;
    }
    const cost = stage.staminaCost + diffMeta.staminaAdd;
    if (staminaInfo.stamina < cost) {
      showNotice(`พลังงานไม่พอ (ต้องการ ${cost} · มี ${staminaInfo.stamina}) กด + เพื่อเติมพลังงาน`);
      return;
    }

    soundFx.tap();
    // Deduct stamina on launch (refund 100% on cancel, 50% on defeat)
    onUpdateSave((prev) => {
      const cur = prev.storyMode!;
      const reg = computeStoryStamina(cur.stamina, cur.maxStamina, cur.lastStaminaRegenAt, Date.now());
      return {
        ...prev,
        storyMode: {
          ...cur,
          stamina: Math.max(0, reg.stamina - cost),
          lastStaminaRegenAt: reg.stamina >= cur.maxStamina ? Date.now() : reg.lastStaminaRegenAt,
        },
      };
    });

    const diff = selectedDifficulty;
    const ep = selectedEpisode;
    const scaledEnemies = scaleStoryEnemies(stage.enemies, diff);
    setSelectedStage(null);

    onLaunchBattle({
      modeTitle: `STORY · EP.${ep.order} (${diffMeta.label.toUpperCase()})`,
      stageTitle: `${stage.code} · ${stage.name}`,
      subtitle: `${stage.thSubtitle} · 3★: HP ≥ 45% และจบใน ${stage.starTurnLimit} เทิร์น`,
      backgroundImage: ep.backgroundImage,
      enemies: scaledEnemies,
      onCancel: () => {
        // Refund 100% stamina on cancel
        onUpdateSave((prev) => {
          const cur = prev.storyMode!;
          return {
            ...prev,
            storyMode: {
              ...cur,
              stamina: Math.min(cur.maxStamina + 30, cur.stamina + cost),
            },
          };
        });
      },
      onFinish: ({ outcome, remainingHpRatio, turnsUsed }) => {
        if (outcome === 'DEFEAT') {
          const refund = Math.floor(cost * 0.5);
          onUpdateSave((prev) => {
            const cur = prev.storyMode!;
            return {
              ...prev,
              storyMode: {
                ...cur,
                stamina: Math.min(cur.maxStamina + 30, cur.stamina + refund),
              },
            };
          });
          showNotice(`พ่ายแพ้ที่ด่าน ${stage.code} · คืนพลังงาน +${refund} Stamina (ลองอัปเกรดทีมหรือ Relic ก่อนท้าทายใหม่)`);
          return;
        }

        const earnedStars: 1 | 2 | 3 =
          remainingHpRatio >= 0.45 && turnsUsed <= stage.starTurnLimit
            ? 3
            : remainingHpRatio >= 0.35 || turnsUsed <= stage.starTurnLimit + 2
              ? 2
              : 1;

        const prevStars = save.storyMode?.stageStars?.[stage.id]?.[diff] || 0;
        const isFirstClear = prevStars === 0;
        const baseRw: StoryStageReward = isFirstClear ? stage.firstClearRewards : stage.repeatRewards;
        const rw = scaleStoryRewards(baseRw, diff, isFirstClear);

        let droppedRelic: EquipmentItem | null = null;
        if (rw.relicRarity && rw.relicDropChance && Math.random() < rw.relicDropChance) {
          droppedRelic = createEquipmentByRarity(rw.relicRarity);
        }

        onUpdateSave((prev) => {
          const cur = prev.storyMode!;
          const prevStageStars = cur.stageStars[stage.id]?.[diff] || 0;
          const bestStars = Math.max(prevStageStars, earnedStars) as 0 | 1 | 2 | 3;
          return {
            ...prev,
            gold: prev.gold + rw.gold,
            expPool: prev.expPool + rw.exp,
            gems: prev.gems + rw.gems,
            totalBattlesWon: prev.totalBattlesWon + 1,
            commanderExp: getEffectiveCommanderExp(prev) + rw.commanderExp,
            materials: {
              ...prev.materials,
              coreCrystal: prev.materials.coreCrystal + (rw.coreCrystal || 0),
              skillModule: prev.materials.skillModule + (rw.skillModule || 0),
              gearAlloy: prev.materials.gearAlloy + (rw.gearAlloy || 0),
              relicRemains: (prev.materials.relicRemains || 0) + (rw.relicRemains || 0),
              formCatalyst: (prev.materials.formCatalyst || 0) + (rw.formCatalyst || 0),
            },
            inventory: droppedRelic ? [droppedRelic, ...prev.inventory] : prev.inventory,
            storyMode: {
              ...cur,
              stageStars: {
                ...cur.stageStars,
                [stage.id]: {
                  ...(cur.stageStars[stage.id] || {}),
                  [diff]: bestStars,
                },
              },
            },
            missions: incrementMissionProgress(prev, { story_clears: 1 }),
          };
        });

        const statText = droppedRelic?.mainStat
          ? ` [${RELIC_STAT_LABELS[droppedRelic.mainStat.key].label} ${formatRelicStatValue(droppedRelic.mainStat)}]`
          : '';
        showNotice(
          `เคลียร์ ${stage.code} (${'★'.repeat(earnedStars)}${'☆'.repeat(3 - earnedStars)}) · +${rw.gold.toLocaleString()} Gold · +${rw.exp.toLocaleString()} EXP${
            rw.gems > 0 ? ` · +${rw.gems} Gems` : ''
          }${rw.coreCrystal ? ` · +${rw.coreCrystal} Core` : ''}${
            rw.relicRemains ? ` · +${rw.relicRemains} Scrap` : ''
          }${droppedRelic ? ` · ${droppedRelic.name} (${droppedRelic.rarity})${statText}` : ''}`,
          4800
        );
      },
    });
  };

  // SVG path points connecting nodes 1..6 across the Episode World Map
  const pathD = useMemo(() => {
    const pts = selectedEpisode.stages.map((s) => `${s.xPct * 10},${s.yPct * 3.6}`);
    return `M ${pts.join(' L ')}`;
  }, [selectedEpisode]);

  const frontierIdx = useMemo(() => {
    const idx = selectedEpisode.stages.findIndex(
      (s, i) =>
        isStoryStageUnlocked(stageStars, selectedEpisode, i, selectedDifficulty) &&
        (stageStars[s.id]?.[selectedDifficulty] || 0) === 0
    );
    return idx >= 0 ? idx : -1;
  }, [selectedEpisode, stageStars, selectedDifficulty]);

  const modalScaledEnemies = selectedStage ? scaleStoryEnemies(selectedStage.enemies, selectedDifficulty) : [];
  const modalFirstRw = selectedStage ? scaleStoryRewards(selectedStage.firstClearRewards, selectedDifficulty, true) : null;
  const modalRepeatRw = selectedStage ? scaleStoryRewards(selectedStage.repeatRewards, selectedDifficulty, false) : null;
  const modalStageCost = selectedStage ? selectedStage.staminaCost + diffMeta.staminaAdd : 0;
  const modalRecPower = selectedStage ? Math.round(selectedStage.recommendedPower * diffMeta.recPowerMult) : 0;
  const modalPrevStars = selectedStage ? stageStars[selectedStage.id]?.[selectedDifficulty] || 0 : 0;

  return (
    <div className="space-y-4">
      {/* Header + Stamina Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 px-0.5 pb-2 border-b border-white/10">
        <div>
          <div className="text-[11px] font-mono text-amber-300/90">
            01 · แผนที่สำรวจโลกไรเดอร์
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <BookOpen className="w-5 h-5 text-amber-300" />
            <span>Story Mode · แผนที่เนื้อเรื่องโลกไรเดอร์</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Stamina Pill */}
          <div className="bg-[#0B0E1A] border border-cyan-500/40 px-2.5 py-1.5 flex items-center gap-2 text-xs font-mono">
            <Zap className="w-4 h-4 text-cyan-300 shrink-0" />
            <span className="text-cyan-200 font-bold tabular-nums">
              {staminaInfo.stamina}/{maxStamina}
            </span>
            {staminaInfo.nextRegenSec > 0 && (
              <span className="text-[10px] text-slate-400 tabular-nums hidden sm:inline">
                (+1 ใน {formatRegenCountdown(staminaInfo.nextRegenSec)})
              </span>
            )}
            <button
              type="button"
              onClick={handleRefillStamina}
              title={`ใช้ ${STORY_REFILL_COST_GEMS} Gems เติม +${STORY_REFILL_AMOUNT} พลังงาน (เหลือ ${STORY_DAILY_REFILL_LIMIT - dailyRefillsUsed}/${STORY_DAILY_REFILL_LIMIT} วันนี้)`}
              className="w-5 h-5 bg-cyan-600 hover:bg-cyan-500 text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Difficulty Switcher */}
          <div className="inline-flex items-center gap-1 bg-[#0B0E1A] p-1 border border-white/10">
            {DIFFICULTIES.map((d) => {
              const unlocked = isDifficultyUnlocked(d);
              const active = selectedDifficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`min-h-[30px] px-2.5 text-[11px] font-mono font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? `${STORY_DIFFICULTY_META[d].badgeClass} border`
                      : unlocked
                        ? 'text-slate-400 hover:text-white'
                        : 'text-slate-600'
                  }`}
                >
                  {!unlocked && <Lock className="w-3 h-3" />}
                  <span>{STORY_DIFFICULTY_META[d].label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-950/90 border border-emerald-400/70 px-3.5 py-2 text-xs font-mono text-emerald-200">
          {notice}
        </div>
      )}

      {/* Episode Selector Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {STORY_EPISODES.map((ep) => {
          const totals = getEpisodeStarTotals(stageStars, ep, selectedDifficulty);
          const epUnlocked = isStoryStageUnlocked(stageStars, ep, 0, selectedDifficulty);
          const active = selectedEpisode.id === ep.id;
          return (
            <button
              key={ep.id}
              type="button"
              onClick={() => setEpisode(ep.id)}
              className={`relative overflow-hidden text-left p-2.5 border transition-all cursor-pointer ${
                active
                  ? 'border-[#D9B675] bg-[#161B30] shadow-[0_0_16px_rgba(217,182,117,0.2)]'
                  : 'border-white/10 bg-[#0B0E1A]/90 hover:border-white/30'
              }`}
            >
              <img
                src={ep.backgroundImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-25 pixelated pointer-events-none"
              />
              <div className={`absolute inset-0 bg-gradient-to-r ${ep.accentClass} opacity-60 pointer-events-none`} />
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-amber-300 font-bold">
                    EP.{ep.order} · {ep.eraTag}
                  </div>
                  <div className="text-xs font-bold text-white truncate">{ep.title}</div>
                </div>
                {!epUnlocked && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />}
              </div>
              <div className="relative z-10 mt-1.5 flex items-center justify-between text-[10.5px] font-mono">
                <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  {totals.earned}/{totals.max}
                </span>
                <span className="text-slate-300">
                  {totals.earned === totals.max ? 'ครบแล้ว!' : epUnlocked ? 'เปิดแล้ว' : 'ล็อก'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main CRK-style Episode Map Canvas */}
      <section className="relative border-2 border-[#D9B675]/60 bg-[#090B14] overflow-hidden shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
        <div className="relative h-[300px] sm:h-[360px] w-full overflow-hidden">
          <img
            src={selectedEpisode.backgroundImage}
            alt={selectedEpisode.title}
            className="w-full h-full object-cover pixelated opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B14]/90 via-[#090B14]/25 to-[#090B14]/55" />

          {/* Episode Title Banner inside map */}
          <div className="absolute top-3 left-3.5 right-3.5 flex flex-wrap items-start justify-between gap-2 z-10 pointer-events-none">
            <div className="bg-[#090C16]/85 border border-[#D9B675]/45 px-3 py-1.5 backdrop-blur-xs">
              <div className="text-[10px] font-mono text-amber-300 font-bold">
                {selectedEpisode.eraTag} · {diffMeta.label.toUpperCase()} MODE
              </div>
              <div className="text-sm sm:text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                {selectedEpisode.thTitle}
              </div>
            </div>
            <div className="bg-[#090C16]/85 border border-white/15 px-2.5 py-1 text-[10.5px] font-mono text-slate-200 max-w-xs hidden md:block">
              {diffMeta.descTh}
            </div>
          </div>

          {/* Winding Path SVG */}
          <svg
            viewBox="0 0 1000 360"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <path
              d={pathD}
              fill="none"
              stroke="rgba(15,23,42,0.85)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke={selectedDifficulty === 'DARK' ? '#FB7185' : selectedDifficulty === 'HARD' ? '#FBBF24' : '#FDE68A'}
              strokeWidth="4"
              strokeDasharray="12 10"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
            />
          </svg>

          {/* Interactive Stage Nodes */}
          {selectedEpisode.stages.map((stage, idx) => {
            const unlocked = isStoryStageUnlocked(stageStars, selectedEpisode, idx, selectedDifficulty);
            const stars = stageStars[stage.id]?.[selectedDifficulty] || 0;
            const isFrontier = idx === frontierIdx;
            const nodePower = Math.round(stage.recommendedPower * diffMeta.recPowerMult);

            return (
              <div
                key={stage.id}
                style={{ left: `${stage.xPct}%`, top: `${stage.yPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!unlocked) {
                      showNotice('กรุณาผ่านด่านก่อนหน้าในระดับความยากนี้เพื่อปลดล็อก');
                      return;
                    }
                    soundFx.tap();
                    setSelectedStage(stage);
                  }}
                  className={`relative group transition-transform ${
                    unlocked ? 'hover:scale-110 cursor-pointer' : 'opacity-65 cursor-not-allowed'
                  }`}
                >
                  {isFrontier && (
                    <span className="absolute -inset-2 rounded-full border-2 border-amber-300/85 animate-ping pointer-events-none" />
                  )}
                  <div
                    className={`flex flex-col items-center justify-center border-2 shadow-[0_6px_16px_rgba(0,0,0,0.65)] ${
                      stage.isBoss
                        ? 'w-14 h-14 sm:w-16 sm:h-16 rounded-full'
                        : stage.isMiniBoss
                          ? 'w-12 h-12 sm:w-14 sm:h-14 rounded-lg'
                          : 'w-11 h-11 sm:w-12 sm:h-12 rounded-full'
                    } ${
                      !unlocked
                        ? 'bg-[#121622] border-slate-600 text-slate-500'
                        : stars === 3
                          ? 'bg-gradient-to-br from-amber-500 to-yellow-700 border-yellow-200 text-[#090B14]'
                          : stars > 0
                            ? 'bg-gradient-to-br from-emerald-600 to-teal-900 border-emerald-300 text-white'
                            : stage.isBoss
                              ? 'bg-gradient-to-br from-rose-600 to-red-950 border-rose-300 text-white'
                              : 'bg-gradient-to-br from-indigo-600 to-slate-900 border-amber-300/90 text-white'
                    }`}
                  >
                    {!unlocked ? (
                      <Lock className="w-4 h-4" />
                    ) : stage.isBoss ? (
                      <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-amber-200" />
                    ) : stage.isMiniBoss ? (
                      <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-orange-200" />
                    ) : (
                      <Swords className="w-4 h-4" />
                    )}
                    <span className="text-[10px] sm:text-[11px] font-mono font-bold leading-none mt-0.5">
                      {stage.code}
                    </span>
                  </div>
                </button>

                {/* Star Bar underneath Node */}
                <div className="mt-1 px-1.5 py-0.5 bg-[#090C16]/90 border border-white/15 flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                        stars >= n ? 'fill-amber-300 text-amber-300' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>

                {/* Power hint on larger screens */}
                <div
                  className={`hidden sm:block mt-0.5 px-1.5 bg-[#090C16]/85 text-[9.5px] font-mono tabular-nums ${
                    teamPower >= nodePower ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  ⚡{nodePower.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>

        {/* Episode Star Progress & Treasure Chest Bar (CRK-style) */}
        <div className="px-3.5 py-3 bg-[#0C1020] border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-amber-300 font-bold inline-flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                ดาวประจำตอน: {starTotals.earned} / {starTotals.max}
              </span>
              <span className="text-slate-400 text-[11px]">
                ทีมของคุณ: <strong className="text-cyan-300">{teamPower.toLocaleString()}</strong>
              </span>
            </div>
            <div className="w-full h-2.5 bg-black/60 border border-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-200 transition-all"
                style={{ width: `${Math.min(100, Math.round((starTotals.earned / starTotals.max) * 100))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {selectedEpisode.chests.map((chest) => {
              const key = getStoryStageKey(selectedEpisode.id, selectedDifficulty, chest.id);
              const claimed = claimedChests.includes(key);
              const ready = !claimed && starTotals.earned >= chest.starsRequired;
              return (
                <button
                  key={chest.id}
                  type="button"
                  disabled={claimed || !ready}
                  onClick={() => handleClaimChest(chest)}
                  className={`min-h-[42px] px-3 py-1.5 border text-xs font-mono font-bold inline-flex items-center gap-1.5 transition-all ${
                    claimed
                      ? 'bg-[#121625] border-emerald-500/35 text-emerald-400/70 cursor-default'
                      : ready
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-500 border-yellow-200 text-[#090B14] shadow-[0_0_16px_rgba(251,191,36,0.45)] cursor-pointer animate-pulse'
                        : 'bg-[#121728] border-white/12 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {claimed ? <CheckCircle2 className="w-4 h-4" /> : <Gift className="w-4 h-4" />}
                  <span>{chest.label}</span>
                  {ready && <Sparkles className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stage Briefing & Dialogue Modal */}
      {selectedStage && modalFirstRw && modalRepeatRw && (
        <div className="fixed inset-0 z-[70] bg-black/78 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pl-safe pr-safe">
          <div className="w-full max-w-xl max-h-[92dvh] flex flex-col bg-[#101424] pixel-frame-gold overflow-hidden">
            <div className="relative px-4 py-3 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="text-[10.5px] font-mono text-amber-300 font-bold">
                  EP.{selectedEpisode.order} · {selectedStage.code} · {diffMeta.label.toUpperCase()}
                </div>
                <h3 className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {selectedStage.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStage(null)}
                className="min-h-[34px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>ปิด</span>
              </button>
            </div>

            <div className="p-4 space-y-3.5 overflow-y-auto">
              {/* Story Dialogue Strip */}
              <div className="bg-[#0B0E1A] border border-amber-400/25 p-3 space-y-2">
                <div className="text-[10px] font-mono text-amber-300/90 uppercase tracking-wider">
                  บทสนทนาเนื้อเรื่อง
                </div>
                {selectedStage.storyIntro.map((line, i) => (
                  <div key={i} className="text-xs leading-relaxed">
                    <span
                      className={`font-bold mr-1.5 ${
                        line.role === 'BOSS'
                          ? 'text-rose-300'
                          : line.role === 'HERO'
                            ? 'text-amber-300'
                            : line.role === 'ALLY'
                              ? 'text-cyan-300'
                              : 'text-slate-400'
                      }`}
                    >
                      {line.speaker}:
                    </span>
                    <span className="text-slate-200">{line.text}</span>
                  </div>
                ))}
              </div>

              {/* Enemies Preview */}
              <div className="bg-[#0B0E1A] border border-white/10 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-300">ศัตรูประจำด่าน ({modalScaledEnemies.length})</span>
                  <span className={teamPower >= modalRecPower ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                    พลังแนะนำ {modalRecPower.toLocaleString()} (ทีม {teamPower.toLocaleString()})
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {modalScaledEnemies.map((e) => (
                    <div key={e.id} className="bg-[#12182C] border border-white/10 p-2 flex items-center gap-2.5">
                      <div className="w-11 h-11 bg-black/50 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
                        <PixelSprite enemy={e} size={38} anim="IDLE" />
                      </div>
                      <div className="min-w-0 text-[11px] font-mono">
                        <div className="font-bold text-white truncate">
                          {e.isBoss && <span className="text-rose-400 mr-1">[BOSS]</span>}
                          {e.name}
                        </div>
                        <div className="text-slate-400 inline-flex items-center gap-1">
                          <ElementIcon element={e.element} size={14} />
                          <span>Lv.{e.level} · {e.element}</span>
                        </div>
                        <div className="text-amber-200/90 tabular-nums">
                          HP {e.hp.toLocaleString()} · ATK {e.atk.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3-Star Conditions */}
              <div className="bg-[#0B0E1A] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  1★ ผ่านด่าน
                </span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  2★ HP ≥ 35% หรือ ≤ {selectedStage.starTurnLimit + 2} เทิร์น
                </span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  3★ HP ≥ 45% และ ≤ {selectedStage.starTurnLimit} เทิร์น
                </span>
              </div>

              {/* Rewards Preview */}
              <div className="bg-[#0B0E1A] border border-white/10 p-3 space-y-2">
                <div className="text-[11px] font-mono text-slate-300">
                  {modalPrevStars === 0 ? 'รางวัลเคลียร์ครั้งแรก (First Clear)' : 'รางวัลเคลียร์ซ้ำ (Repeat Clear)'}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-mono">
                  {(() => {
                    const rw = modalPrevStars === 0 ? modalFirstRw : modalRepeatRw;
                    return (
                      <>
                        <ItemAmount id="gold" amount={rw.gold} prefix="+" size={16} />
                        <ItemAmount id="exp" amount={rw.exp} prefix="+" size={16} />
                        {rw.gems > 0 && <ItemAmount id="gem" amount={rw.gems} prefix="+" size={16} />}
                        <ItemAmount id="commanderExp" amount={rw.commanderExp} prefix="+" size={16} />
                        {rw.coreCrystal ? <ItemAmount id="coreCrystal" amount={rw.coreCrystal} prefix="+" size={16} /> : null}
                        {rw.skillModule ? <ItemAmount id="skillModule" amount={rw.skillModule} prefix="+" size={16} /> : null}
                        {rw.gearAlloy ? <ItemAmount id="gearAlloy" amount={rw.gearAlloy} prefix="+" size={16} /> : null}
                        {rw.formCatalyst ? <ItemAmount id="formCatalyst" amount={rw.formCatalyst} prefix="+" size={16} /> : null}
                        {rw.relicRemains ? (
                          <span className="text-amber-200 font-bold">+{rw.relicRemains} Scrap</span>
                        ) : null}
                        {rw.relicRarity && rw.relicDropChance ? (
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <ItemIcon id="relic" size={16} />
                            <span>
                              {rw.relicRarity} ({Math.round(rw.relicDropChance * 100)}%)
                            </span>
                          </span>
                        ) : null}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-[#0E1120] border-t border-white/12 flex items-center justify-between gap-2.5 shrink-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300">
                <Zap className="w-4 h-4" />
                <span>ใช้พลังงาน {modalStageCost}</span>
              </div>
              <button
                type="button"
                onClick={() => handleLaunchStage(selectedStage)}
                className="min-h-[42px] px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-[#090B14] font-bold text-xs pixel-btn inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>{hasTeam ? 'เริ่มต่อสู้!' : 'ไปจัดทีมก่อนสู้'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

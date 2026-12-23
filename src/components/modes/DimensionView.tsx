import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Compass,
  Crown,
  Gift,
  Heart,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { KAMEN_RIDER_STAGE_BACKGROUNDS, STAGE_BACKGROUNDS } from '../../data/stageBackgrounds';
import {
  buildDimensionEnemies,
  DIMENSION_BLESSINGS,
  DIMENSION_DIFFICULTIES,
  generateDimensionMap,
} from '../../data/modesData';
import { formatRelicStatValue, RELIC_STAT_LABELS } from '../../data/relics';
import { AuthSession } from '../../services/authService';
import {
  OnlinePlayerSnapshot,
  buildOnlineLeaderboardRows,
  fetchOnlinePlayers,
} from '../../services/onlineService';
import { DimensionBlessing, DimensionMapNode, EquipmentItem, PlayerSaveState, Rarity } from '../../types/game';
import { computeTeamPower, createEquipmentByRarity, getEffectiveCommanderExp } from '../../utils/gameLogic';
import { incrementMissionProgress } from '../../utils/missionsLogic';
import { soundFx } from '../../utils/soundFx';
import { ItemAmount, ItemIcon, ItemIconId } from '../ItemIcon';
import { ModeBattleConfig } from '../ModeBattleModal';

interface DimensionViewProps {
  save: PlayerSaveState;
  authSession?: AuthSession;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onLaunchBattle: (config: ModeBattleConfig) => void;
  onGoToTeam: () => void;
}

export const DimensionView: React.FC<DimensionViewProps> = ({
  save,
  authSession,
  onUpdateSave,
  onLaunchBattle,
  onGoToTeam,
}) => {
  const [selectedDiff, setSelectedDiff] = useState(1);
  const [activeSubTab, setActiveSubTab] = useState<'RUN' | 'SHOP' | 'RANKING'>('RUN');
  const [shopNodeModal, setShopNodeModal] = useState<DimensionMapNode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [realPlayers, setRealPlayers] = useState<OnlinePlayerSnapshot[]>([]);
  const [loadingRanking, setLoadingRanking] = useState(false);

  const teamPower = computeTeamPower(save);
  const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  const run = save.dimension.activeRun;
  const myUid = authSession?.mode === 'FIREBASE' ? authSession.uid : null;

  const refreshRanking = useCallback(async (force = false) => {
    setLoadingRanking(true);
    try {
      const res = await fetchOnlinePlayers('DIMENSION', force);
      setRealPlayers(res.players);
    } catch {
      // fallback gracefully
    } finally {
      setLoadingRanking(false);
    }
  }, []);

  useEffect(() => {
    if (activeSubTab === 'RANKING') {
      void refreshRanking(false);
    }
  }, [activeSubTab, refreshRanking]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const activeBlessings = (run?.blessings || [])
    .map((id) => DIMENSION_BLESSINGS.find((b) => b.id === id))
    .filter((b): b is DimensionBlessing => Boolean(b));

  const pickThreeBlessings = () => {
    const owned = new Set(run?.blessings || []);
    const pool = DIMENSION_BLESSINGS.filter((b) => !owned.has(b.id));
    const source = pool.length >= 3 ? pool : DIMENSION_BLESSINGS;
    return [...source].sort(() => Math.random() - 0.5).slice(0, 3).map((b) => b.id);
  };

  const handleStartRun = () => {
    if (!hasTeam) {
      onGoToTeam();
      return;
    }
    soundFx.buff();
    const nodes = generateDimensionMap(selectedDiff);
    onUpdateSave((prev) => ({
      ...prev,
      dimension: {
        ...prev.dimension,
        activeRun: {
          active: true,
          difficulty: selectedDiff,
          currentStep: 0,
          fragments: 120,
          hpRatio: 1,
          blessings: [],
          nodes,
          pendingBlessingChoices: pickThreeBlessings(),
          runScore: 0,
        },
      },
    }));
  };

  const handleChooseBlessing = (blessingId: string) => {
    soundFx.buff();
    onUpdateSave((prev) => {
      if (!prev.dimension.activeRun) return prev;
      return {
        ...prev,
        dimension: {
          ...prev.dimension,
          activeRun: {
            ...prev.dimension.activeRun,
            blessings: [...prev.dimension.activeRun.blessings, blessingId],
            pendingBlessingChoices: [],
          },
        },
      };
    });
  };

  const completeNodeStep = (
    nodeId: string,
    extraCoins: number,
    scoreAdd: number,
    nextHpRatio: number,
    grantBlessingChoice: boolean,
    droppedRelic: EquipmentItem | null = null
  ) => {
    onUpdateSave((prev) => {
      const curRun = prev.dimension.activeRun;
      if (!curRun) return prev;
      const node = curRun.nodes.find((n) => n.id === nodeId);
      const isBoss = node?.type === 'BOSS';
      const nextScore = curRun.runScore + scoreAdd;

      if (isBoss) {
        const diffMeta = DIMENSION_DIFFICULTIES[Math.max(0, curRun.difficulty - 1)];
        const totalCoins = diffMeta.coinReward + extraCoins;
        const totalRunScore = nextScore + curRun.difficulty * 650;
        const bossCmdExp = 120 + curRun.difficulty * 28;
        return {
          ...prev,
          dimensionCoins: prev.dimensionCoins + totalCoins,
          gems: prev.gems + 80 + curRun.difficulty * 25,
          totalBattlesWon: prev.totalBattlesWon + 1,
          commanderExp: getEffectiveCommanderExp(prev) + bossCmdExp,
          materials: {
            ...prev.materials,
            coreCrystal: prev.materials.coreCrystal + 4 * curRun.difficulty,
          },
          inventory: droppedRelic ? [droppedRelic, ...prev.inventory] : prev.inventory,
          dimension: {
            weeklyScore: prev.dimension.weeklyScore + totalRunScore,
            bestScore: Math.max(prev.dimension.bestScore, totalRunScore),
            runsCleared: prev.dimension.runsCleared + 1,
            activeRun: null,
          },
          missions: incrementMissionProgress(prev, { dimension_steps: 1 }),
        };
      }

      const updatedNodes = curRun.nodes.map((n) => (n.id === nodeId ? { ...n, cleared: true } : n));
      const owned = new Set(curRun.blessings);
      const pool = DIMENSION_BLESSINGS.filter((b) => !owned.has(b.id));
      const src = pool.length >= 3 ? pool : DIMENSION_BLESSINGS;
      const choices = grantBlessingChoice ? [...src].sort(() => Math.random() - 0.5).slice(0, 3).map((b) => b.id) : [];
      const isBattleNode = node?.type === 'COMBAT' || node?.type === 'ELITE';
      const nodeCmdExp =
        node?.type === 'ELITE'
          ? 85 + curRun.difficulty * 12
          : node?.type === 'COMBAT'
            ? 55 + curRun.difficulty * 10
            : 0;

      return {
        ...prev,
        dimensionCoins: prev.dimensionCoins + extraCoins,
        totalBattlesWon: prev.totalBattlesWon + (isBattleNode ? 1 : 0),
        commanderExp: getEffectiveCommanderExp(prev) + nodeCmdExp,
        inventory: droppedRelic ? [droppedRelic, ...prev.inventory] : prev.inventory,
        dimension: {
          ...prev.dimension,
          weeklyScore: prev.dimension.weeklyScore + scoreAdd,
          activeRun: {
            ...curRun,
            currentStep: Math.min(4, curRun.currentStep + 1),
            fragments: curRun.fragments + 60,
            hpRatio: nextHpRatio,
            nodes: updatedNodes,
            pendingBlessingChoices: choices,
            runScore: nextScore,
          },
        },
        missions: incrementMissionProgress(prev, { dimension_steps: 1 }),
      };
    });
  };

  const handleEnterNode = (node: DimensionMapNode) => {
    if (!run || node.step !== run.currentStep) return;
    if (!hasTeam) {
      onGoToTeam();
      return;
    }
    soundFx.tap();

    if (node.type === 'REST') {
      soundFx.buff();
      const healed = Math.min(1, run.hpRatio + 0.45);
      completeNodeStep(node.id, 25, 180, healed, false);
      showNotice('พักฟื้นที่ Respite Sanctuary: ฟื้น HP +45% และรับ +25 Dimension Coins');
      return;
    }

    if (node.type === 'TREASURE') {
      soundFx.buff();
      const treasureRelic =
        Math.random() < 0.5
          ? createEquipmentByRarity((run.difficulty >= 2 ? 'SR' : 'R') as Rarity)
          : null;
      completeNodeStep(node.id, 65, 260, run.hpRatio, true, treasureRelic);
      showNotice(
        `เปิดห้องสมบัติ: +65 Dimension Coins และเลือก Blessing ใหม่!${
          treasureRelic ? ` · ได้รับ Relic: ${treasureRelic.name} (${treasureRelic.rarity})` : ''
        }`
      );
      return;
    }

    if (node.type === 'SHOP') {
      setShopNodeModal(node);
      return;
    }

    const enemies = buildDimensionEnemies(node.type, run.difficulty);
    onLaunchBattle({
      modeTitle: `RIDER DIMENSION · WORLD ${run.difficulty}`,
      stageTitle: node.title,
      subtitle: `Blessings ที่ใช้งาน: ${activeBlessings.length} · Squad HP ${Math.round(run.hpRatio * 100)}%`,
      backgroundImage:
        node.type === 'BOSS'
          ? STAGE_BACKGROUNDS.zioClock
          : KAMEN_RIDER_STAGE_BACKGROUNDS[(run.difficulty + node.step) % KAMEN_RIDER_STAGE_BACKGROUNDS.length],
      enemies,
      blessings: activeBlessings,
      initialHpRatio: run.hpRatio,
      onCancel: () => {},
      onFinish: ({ outcome, remainingHpRatio }) => {
        if (outcome === 'VICTORY') {
          const coins = node.type === 'BOSS' ? 120 : node.type === 'ELITE' ? 55 : 35;
          const pts = (node.type === 'BOSS' ? 800 : node.type === 'ELITE' ? 420 : 250) * run.difficulty;
          let nodeRelic: EquipmentItem | null = null;
          if (node.type === 'BOSS') {
            const bossRarity: Rarity =
              run.difficulty >= 4 ? (Math.random() < 0.35 ? 'UR' : 'SSR') : run.difficulty >= 2 ? 'SSR' : 'SR';
            nodeRelic = createEquipmentByRarity(bossRarity);
          } else if (node.type === 'ELITE') {
            nodeRelic = createEquipmentByRarity((run.difficulty >= 3 ? 'SSR' : 'SR') as Rarity);
          } else if (Math.random() < 0.65) {
            nodeRelic = createEquipmentByRarity((run.difficulty >= 3 ? 'SR' : 'R') as Rarity);
          }

          completeNodeStep(node.id, coins, pts, remainingHpRatio, node.type !== 'BOSS', nodeRelic);
          const statText = nodeRelic?.mainStat
            ? ` [${RELIC_STAT_LABELS[nodeRelic.mainStat.key].label} ${formatRelicStatValue(nodeRelic.mainStat)}]`
            : '';
          if (node.type === 'BOSS') {
            showNotice(
              `พิชิตบอสประจำมิติสำเร็จ! ได้รับ Relic: ${nodeRelic?.name} (${nodeRelic?.rarity})${statText} + Dimension Coins + Gems`
            );
          } else if (nodeRelic) {
            showNotice(`ชนะจุด ${node.type}! ได้รับ Relic: ${nodeRelic.name} (${nodeRelic.rarity})${statText}`);
          }
        } else {
          onUpdateSave((prev) => ({
            ...prev,
            dimension: {
              ...prev.dimension,
              activeRun: null,
            },
          }));
          showNotice('ทีมพ่ายแพ้ในการสำรวจมิติ — สามารถเริ่มรอบใหม่ได้ทันที');
        }
      },
    });
  };

  const handleBuyDimensionItem = (kind: 'RELIC_SR' | 'RELIC_SSR' | 'CRYSTAL' | 'GEMS', cost: number) => {
    if (save.dimensionCoins < cost) return;
    soundFx.buff();
    onUpdateSave((prev) => {
      if (prev.dimensionCoins < cost) return prev;
      if (kind === 'RELIC_SR' || kind === 'RELIC_SSR') {
        const eq = createEquipmentByRarity(kind === 'RELIC_SSR' ? 'SSR' : 'SR');
        return { ...prev, dimensionCoins: prev.dimensionCoins - cost, inventory: [eq, ...prev.inventory] };
      }
      if (kind === 'CRYSTAL') {
        return {
          ...prev,
          dimensionCoins: prev.dimensionCoins - cost,
          materials: { ...prev.materials, coreCrystal: prev.materials.coreCrystal + 10 },
        };
      }
      return { ...prev, dimensionCoins: prev.dimensionCoins - cost, gems: prev.gems + 160 };
    });
    showNotice('แลกของรางวัล Dimension สำเร็จ!');
  };

  const leaderboard = useMemo(
    () =>
      buildOnlineLeaderboardRows({
        category: 'DIMENSION',
        realPlayers,
        save,
        myUid,
        myDisplayName: authSession?.displayName || save.playerName || 'Commander',
        includeBots: true,
      }),
    [realPlayers, save, myUid, authSession?.displayName]
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-3 px-0.5 pb-2 border-b border-white/10">
        <div>
          <div className="text-[11px] font-mono text-violet-300/90">
            08 · สำรวจมิติและเลือกเส้นทาง
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Compass className="w-5 h-5 text-violet-300" />
            <span>Rider Dimension</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
          <ItemAmount id="dimensionCoin" amount={save.dimensionCoins} showLabel size={18} />
          <span className="text-slate-400">
            Weekly <strong className="text-amber-300">{save.dimension.weeklyScore.toLocaleString()}</strong>
          </span>
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-950/90 border border-emerald-400 px-3.5 py-2 text-xs font-mono text-emerald-200">
          {notice}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 bg-[#0B0E1A] p-1.5 border border-[#28314D]">
        {(['RUN', 'SHOP', 'RANKING'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              soundFx.tap();
              setActiveSubTab(tab);
            }}
            className={`min-h-[38px] px-4 text-xs font-mono font-bold cursor-pointer ${
              activeSubTab === tab ? 'bg-violet-500 text-white' : 'text-slate-300 hover:bg-[#161E35]'
            }`}
          >
            {tab === 'RUN' ? 'EXPEDITION MAP' : tab === 'SHOP' ? 'DIMENSION SHOP' : 'WEEKLY RANKING'}
          </button>
        ))}
      </div>

      {activeSubTab === 'RUN' && !run && (
        <section className="bg-[#0B0E1A] border border-[#28314D] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-300">เลือกระดับความยากของมิติ</h3>
              <p className="text-xs text-slate-400">แผนที่ 5 ชั้นสุ่มเส้นทางใหม่ทุกครั้ง · สะสม Blessing &amp; Curio เพื่อปราบบอส Evolto ประจำมิติ</p>
            </div>
            <div className="text-xs font-mono text-slate-300">
              TEAM PWR: <strong className="text-amber-300">{teamPower.toLocaleString()}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DIMENSION_DIFFICULTIES.map((d) => {
              const sel = selectedDiff === d.level;
              return (
                <button
                  key={d.level}
                  onClick={() => {
                    soundFx.tap();
                    setSelectedDiff(d.level);
                  }}
                  className={`p-3.5 text-left border transition-all cursor-pointer ${
                    sel
                      ? 'bg-[#1A1638] border-violet-400 ring-1 ring-violet-400'
                      : 'bg-[#111629] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="text-[10px] font-mono text-violet-300">WORLD {d.level}</div>
                  <div className="text-sm font-bold text-white mt-0.5">{d.label}</div>
                  <div className="text-[11px] font-mono text-slate-300 mt-2">
                    REC PWR {d.recPower.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono text-amber-300">
                    Clear Reward: +{d.coinReward} Dim Coins
                  </div>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleStartRun}
            className="w-full sm:w-auto min-h-[46px] px-6 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-sm pixel-btn inline-flex items-center justify-center gap-2 cursor-pointer"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Compass className="w-4 h-4" />
            <span>{hasTeam ? `เริ่มสำรวจ World ${selectedDiff}` : 'จัดทีม Rider ก่อนเข้ามิติ'}</span>
          </button>
        </section>
      )}

      {activeSubTab === 'RUN' && run && (
        <section className="space-y-4">
          {/* Active Run Status */}
          <div className="bg-[#11152A] border border-violet-500/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span className="px-2 py-0.5 bg-violet-600 text-white font-bold">WORLD {run.difficulty}</span>
              <span className="text-emerald-300">SQUAD HP: {Math.round(run.hpRatio * 100)}%</span>
              <span className="text-cyan-300">FRAGMENTS: {run.fragments}</span>
              <span className="text-amber-300">RUN SCORE: {run.runScore.toLocaleString()}</span>
            </div>
            <button
              onClick={() => {
                soundFx.tap();
                onUpdateSave((prev) => ({
                  ...prev,
                  dimension: { ...prev.dimension, activeRun: null },
                }));
              }}
              className="px-3 py-1.5 bg-rose-950 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>รีเซ็ตแผนที่</span>
            </button>
          </div>

          {/* Pending Blessing Selector */}
          {run.pendingBlessingChoices.length > 0 && (
            <div className="bg-[#171333] border-2 border-amber-400 p-4 space-y-3">
              <div className="text-xs font-mono font-bold text-amber-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>เลือก DIMENSION BLESSING (1 อย่าง) เพื่อเสริมพลังทีมตลอดรอบนี้</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {run.pendingBlessingChoices.map((bId) => {
                  const b = DIMENSION_BLESSINGS.find((x) => x.id === bId);
                  if (!b) return null;
                  return (
                    <button
                      key={b.id}
                      onClick={() => handleChooseBlessing(b.id)}
                      className="p-3 bg-[#0E1224] hover:bg-[#1A2142] border border-amber-400/60 text-left cursor-pointer space-y-1 transition-colors"
                    >
                      <div className="text-[10px] font-mono text-amber-300">{b.rarity} BLESSING</div>
                      <div className="text-sm font-bold text-white">{b.name}</div>
                      <p className="text-xs text-slate-300 leading-relaxed">{b.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Branching 5-Step Map */}
          <div className="bg-[#0B0E1A] border border-[#28314D] p-4 space-y-3">
            <div className="text-xs font-mono text-slate-400">
              STAGE PROGRESS: STEP {run.currentStep + 1} / 5 (เลือก 1 เส้นทางในขั้นปัจจุบัน)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {[0, 1, 2, 3, 4].map((step) => {
                const stepNodes = run.nodes.filter((n) => n.step === step);
                const isCurrentStep = step === run.currentStep;
                const isDoneStep = step < run.currentStep;
                return (
                  <div
                    key={step}
                    className={`p-2.5 border space-y-2 ${
                      isCurrentStep
                        ? 'bg-[#141A33] border-violet-400'
                        : isDoneStep
                          ? 'bg-[#0D111E] border-emerald-700/40 opacity-65'
                          : 'bg-[#0D101B] border-white/10 opacity-60'
                    }`}
                  >
                    <div className="text-[10px] font-mono font-bold text-slate-300">
                      {step === 4 ? 'FINAL BOSS' : `STEP ${step + 1}`}
                    </div>
                    {stepNodes.map((node) => {
                      const canEnter = isCurrentStep && run.pendingBlessingChoices.length === 0;
                      const icon =
                        node.type === 'BOSS' ? (
                          <Crown className="w-4 h-4 text-rose-400" />
                        ) : node.type === 'ELITE' ? (
                          <Swords className="w-4 h-4 text-amber-300" />
                        ) : node.type === 'SHOP' ? (
                          <ShoppingBag className="w-4 h-4 text-sky-300" />
                        ) : node.type === 'REST' ? (
                          <Heart className="w-4 h-4 text-emerald-300" />
                        ) : node.type === 'TREASURE' ? (
                          <Gift className="w-4 h-4 text-yellow-300" />
                        ) : (
                          <Swords className="w-4 h-4 text-violet-300" />
                        );
                      return (
                        <button
                          key={node.id}
                          disabled={!canEnter}
                          onClick={() => handleEnterNode(node)}
                          className={`w-full p-2.5 border text-left transition-all flex items-center gap-2 ${
                            node.cleared
                              ? 'bg-emerald-950/50 border-emerald-500/60'
                              : canEnter
                                ? 'bg-[#1C2344] hover:bg-[#26305B] border-violet-400/70 cursor-pointer'
                                : 'bg-[#101424] border-white/10 cursor-not-allowed'
                          }`}
                        >
                          {icon}
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-white truncate">{node.type}</div>
                            <div className="text-[10px] text-slate-400 truncate">{node.title}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {activeBlessings.length > 0 && (
              <div className="pt-2 border-t border-white/10">
                <div className="text-[10px] font-mono text-slate-400 mb-1.5">
                  ACTIVE BLESSINGS &amp; CURIOS ({activeBlessings.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeBlessings.map((b) => (
                    <div key={b.id} className="px-2.5 py-1 bg-[#141A33] border border-violet-500/40 text-[11px] text-violet-200">
                      {b.name} · <span className="text-slate-300">{b.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Node Shop Modal inside Run */}
      {shopNodeModal && run && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111526] border-2 border-sky-400 p-5 space-y-3">
            <h3 className="text-base font-bold text-sky-300">Herta Curio Shop (Fragments: {run.fragments})</h3>
            <p className="text-xs text-slate-300">ใช้ Cosmic Fragments ที่เก็บได้ในรอบนี้เพื่อเตรียมพร้อมก่อนสู้บอส</p>
            <div className="space-y-2">
              <button
                disabled={run.fragments < 80}
                onClick={() => {
                  soundFx.buff();
                  onUpdateSave((prev) => {
                    if (!prev.dimension.activeRun || prev.dimension.activeRun.fragments < 80) return prev;
                    return {
                      ...prev,
                      dimension: {
                        ...prev.dimension,
                        activeRun: {
                          ...prev.dimension.activeRun,
                          fragments: prev.dimension.activeRun.fragments - 80,
                          hpRatio: 1,
                        },
                      },
                    };
                  });
                }}
                className="w-full p-2.5 bg-[#17203A] hover:bg-[#1F2B4E] border border-emerald-500/50 text-left text-xs disabled:opacity-40 cursor-pointer flex justify-between"
              >
                <span className="font-bold text-emerald-300">ฟื้นฟู HP ทีมเต็ม 100%</span>
                <span className="font-mono text-cyan-300">80 FRAG</span>
              </button>
              <button
                disabled={run.fragments < 100}
                onClick={() => {
                  soundFx.buff();
                  const choices = pickThreeBlessings();
                  onUpdateSave((prev) => {
                    if (!prev.dimension.activeRun || prev.dimension.activeRun.fragments < 100) return prev;
                    return {
                      ...prev,
                      dimension: {
                        ...prev.dimension,
                        activeRun: {
                          ...prev.dimension.activeRun,
                          fragments: prev.dimension.activeRun.fragments - 100,
                          pendingBlessingChoices: choices,
                        },
                      },
                    };
                  });
                  completeNodeStep(shopNodeModal.id, 30, 200, run.hpRatio, false);
                  setShopNodeModal(null);
                }}
                className="w-full p-2.5 bg-[#17203A] hover:bg-[#1F2B4E] border border-amber-400/60 text-left text-xs disabled:opacity-40 cursor-pointer flex justify-between"
              >
                <span className="font-bold text-amber-300">ซื้อ Random Blessing (+1)</span>
                <span className="font-mono text-cyan-300">100 FRAG</span>
              </button>
            </div>
            <button
              onClick={() => {
                completeNodeStep(shopNodeModal.id, 20, 150, run.hpRatio, false);
                setShopNodeModal(null);
              }}
              className="w-full min-h-[40px] bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
            >
              ออกจากร้านค้า &amp; ไปขั้นถัดไป
            </button>
          </div>
        </div>
      )}

      {activeSubTab === 'SHOP' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { id: 'RELIC_SR' as const, icon: 'relic' as ItemIconId, title: 'Dimension SR Relic', desc: 'สุ่มอุปกรณ์ระดับ SR เพื่อเสริมพลัง Rider', cost: 120 },
            { id: 'RELIC_SSR' as const, icon: 'relic' as ItemIconId, title: 'Dimension SSR Relic', desc: 'สุ่มอุปกรณ์ระดับ SSR หายาก', cost: 320 },
            { id: 'CRYSTAL' as const, icon: 'coreCrystal' as ItemIconId, title: 'Core Crystal ×10', desc: 'วัตถุดิบหายากสำหรับพัฒนา Rider & Base', cost: 150 },
            { id: 'GEMS' as const, icon: 'gemCluster' as ItemIconId, title: '160 Rider Gems', desc: 'เพชรสำหรับสุ่มกาชาใน Summon', cost: 220 },
          ].map((item) => (
            <div key={item.id} className="bg-[#0B0E1A] border border-white/12 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="w-11 h-11 bg-[#141A30] border border-white/10 flex items-center justify-center">
                  <ItemIcon id={item.icon} size={32} />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{item.title}</div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
              <button
                disabled={save.dimensionCoins < item.cost}
                onClick={() => handleBuyDimensionItem(item.id, item.cost)}
                className="min-h-[40px] px-3 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ItemIcon id="dimensionCoin" size={16} />
                <span className="tabular-nums">แลก {item.cost}</span>
              </button>
            </div>
          ))}
        </section>
      )}

      {activeSubTab === 'RANKING' && (
        <section className="bg-[#0B0E1A] border border-[#28314D] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
            <h3 className="text-sm font-bold text-amber-300 inline-flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              <span>อันดับคะแนนสำรวจมิติรายสัปดาห์ (ออนไลน์)</span>
            </h3>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span>Runs Cleared: {save.dimension.runsCleared}</span>
              <button
                onClick={() => {
                  soundFx.tap();
                  void refreshRanking(true);
                }}
                disabled={loadingRanking}
                className="px-2.5 py-1 bg-[#1B2542] hover:bg-[#25335A] border border-white/15 text-sky-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${loadingRanking ? 'animate-spin' : ''}`} />
                <span>รีเฟรช</span>
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            {leaderboard.map((row, i) => (
              <div
                key={row.id}
                className={`px-3 py-2 border flex items-center justify-between gap-2 text-xs font-mono ${
                  row.isSelf
                    ? 'bg-violet-950/60 border-violet-400 text-amber-200 font-bold'
                    : row.isBot
                      ? 'bg-[#0F1322] border-white/10 text-slate-300'
                      : 'bg-[#121933] border-emerald-500/30 text-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 text-amber-300 font-bold shrink-0">#{i + 1}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[9px] border font-bold shrink-0 inline-flex items-center gap-1 ${
                      row.isBot
                        ? 'bg-slate-900 border-slate-600 text-slate-300'
                        : 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                    }`}
                  >
                    {row.isBot ? <Bot className="w-2.5 h-2.5" /> : <UserCheck className="w-2.5 h-2.5" />}
                    <span>{row.isBot ? 'BOT' : 'ONLINE'}</span>
                  </span>
                  <span className="truncate">{row.displayName}</span>
                </div>
                <span className="tabular-nums shrink-0">{row.score.toLocaleString()} PTS</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

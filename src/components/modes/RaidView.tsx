import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bot, Crown, Flame, Globe, RefreshCw, Skull, Trophy, UserCheck } from 'lucide-react';
import {
  DIFFICULTY_META,
  RAID_BOSSES,
  RAID_COOP_MILESTONES,
} from '../../data/modesData';
import { formatRelicStatValue, RELIC_STAT_LABELS, rollSecretRaidRelic } from '../../data/relics';
import { AuthSession } from '../../services/authService';
import {
  OnlinePlayerSnapshot,
  WorldRaidState,
  buildOnlineLeaderboardRows,
  contributeWorldRaidDamage,
  fetchOnlinePlayers,
  fetchWorldRaidState,
} from '../../services/onlineService';
import { DifficultyTier, EnemyDefinition, EquipmentItem, PlayerSaveState, Rarity, RaidBossDefinition } from '../../types/game';
import { computeTeamPower, createEquipmentByRarity, getEffectiveCommanderExp } from '../../utils/gameLogic';
import { incrementMissionProgress } from '../../utils/missionsLogic';
import { soundFx } from '../../utils/soundFx';
import { ItemAmount, ItemIcon, ItemIconId } from '../ItemIcon';
import { ModeBattleConfig } from '../ModeBattleModal';
import { PixelSprite } from '../PixelSprite';

interface RaidViewProps {
  save: PlayerSaveState;
  authSession?: AuthSession;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onLaunchBattle: (config: ModeBattleConfig) => void;
  onGoToTeam: () => void;
}

const GLOBAL_WORLD_BOSS_MAX_HP = 1_000_000;

export const RaidView: React.FC<RaidViewProps> = ({
  save,
  authSession,
  onUpdateSave,
  onLaunchBattle,
  onGoToTeam,
}) => {
  const [selectedBossId, setSelectedBossId] = useState(RAID_BOSSES[0].id);
  const [difficulty, setDifficulty] = useState<DifficultyTier>('NORMAL');
  const [subTab, setSubTab] = useState<'ASSAULT' | 'RANKING' | 'SHOP'>('ASSAULT');
  const [notice, setNotice] = useState<string | null>(null);
  const [worldRaid, setWorldRaid] = useState<WorldRaidState>({
    eventId: 'coop_evolto',
    bossName: 'World Rift: Ultimate Evolto',
    maxHp: GLOBAL_WORLD_BOSS_MAX_HP,
    totalDamage: 0,
    totalHits: 0,
    lastContributorName: 'กำลังโหลด...',
    isLive: false,
  });
  const [realPlayers, setRealPlayers] = useState<OnlinePlayerSnapshot[]>([]);
  const [loadingRanking, setLoadingRanking] = useState(false);

  const teamPower = computeTeamPower(save);
  const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  const boss = RAID_BOSSES.find((b) => b.id === selectedBossId) || RAID_BOSSES[0];
  const diffMeta = DIFFICULTY_META[difficulty];
  const myUid = authSession?.mode === 'FIREBASE' ? authSession.uid : null;

  const showNotice = (msg: string, durationMs = 3600) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), durationMs);
  };

  const refreshWorldRaid = useCallback(async (force = false) => {
    try {
      const state = await fetchWorldRaidState(force);
      setWorldRaid(state);
    } catch {
      // keep existing state gracefully
    }
  }, []);

  const refreshRaidRanking = useCallback(async (force = false) => {
    setLoadingRanking(true);
    try {
      const res = await fetchOnlinePlayers('RAID', force);
      setRealPlayers(res.players);
    } catch {
      // fallback gracefully
    } finally {
      setLoadingRanking(false);
    }
  }, []);

  useEffect(() => {
    void refreshWorldRaid(false);
  }, [refreshWorldRaid]);

  useEffect(() => {
    if (subTab === 'RANKING') {
      void refreshRaidRanking(false);
    }
  }, [subTab, refreshRaidRanking]);

  const effectiveWorldDamage = Math.max(worldRaid.totalDamage, save.raid.coopContributionDamage);
  const worldMaxHp = worldRaid.maxHp || GLOBAL_WORLD_BOSS_MAX_HP;
  const worldRemainingHp = Math.max(0, worldMaxHp - effectiveWorldDamage);
  const worldHpPct = Math.round((worldRemainingHp / worldMaxHp) * 100);

  const toEnemyDef = (rb: RaidBossDefinition, mult: number): EnemyDefinition => ({
    id: `${rb.id}-enemy`,
    name: rb.name,
    isBoss: true,
    spriteId: rb.spriteId,
    level: difficulty === 'EXTREME' ? 45 : difficulty === 'HARD' ? 25 : 15,
    element: rb.element,
    hp: Math.round(rb.baseHp * mult),
    atk: Math.round(rb.baseAtk * (1 + (mult - 1) * 0.78)),
    def: Math.round(rb.baseDef * (1 + (mult - 1) * 0.7)),
    spd: rb.baseSpd,
    skillName: rb.skillName,
    skillMultiplier: rb.skillMultiplier,
    palette: { body: '#7F1D1D', dark: '#090A0F', accent: '#F59E0B', eye: '#EF4444' },
  });

  const handleStartRaid = () => {
    if (!hasTeam) {
      onGoToTeam();
      return;
    }
    soundFx.tap();
    const enemyBoss = toEnemyDef(boss, diffMeta.statMult);

    onLaunchBattle({
      modeTitle: `RIDER RAID · ${boss.schedule} (${diffMeta.label.toUpperCase()})`,
      stageTitle: boss.name,
      subtitle: `${boss.mechanicTitle}: ${boss.mechanicDesc}`,
      backgroundImage: boss.backgroundImage,
      enemies: [enemyBoss],
      maxWaves: 12,
      isRaid: true,
      onCancel: () => {},
      onFinish: ({ outcome, damageDealt, turnsUsed }) => {
        const speedBonus = outcome === 'VICTORY' ? Math.max(500, (13 - turnsUsed) * 450) : 0;
        const score = Math.round((damageDealt + speedBonus) * diffMeta.rewardMult);
        const coinGain = Math.max(35, Math.round((damageDealt / 180 + (outcome === 'VICTORY' ? 60 : 20)) * diffMeta.rewardMult));
        const gemGain = outcome === 'VICTORY' ? Math.round(90 * diffMeta.rewardMult) : 25;

        let dropItem: EquipmentItem | null = null;
        let secretDrop: EquipmentItem | null = null;

        if (outcome === 'VICTORY') {
          const dropRarity: Rarity =
            difficulty === 'EXTREME'
              ? 'UR'
              : difficulty === 'HARD'
                ? Math.random() < 0.25
                  ? 'UR'
                  : 'SSR'
                : Math.random() < 0.3
                  ? 'SSR'
                  : 'SR';
          dropItem = createEquipmentByRarity(dropRarity);
          // Raid Boss exclusive SECRET Relic set (0.002% drop rate)
          secretDrop = rollSecretRaidRelic();
        }

        const gainedRelics = [secretDrop, dropItem].filter((x): x is EquipmentItem => Boolean(x));

        const cmdExpGain = outcome === 'VICTORY' ? Math.round(135 * diffMeta.rewardMult) : 35;

        onUpdateSave((prev) => ({
          ...prev,
          raidCoins: prev.raidCoins + coinGain,
          gems: prev.gems + gemGain,
          gold: prev.gold + Math.round(450 * diffMeta.rewardMult),
          totalBattlesWon: prev.totalBattlesWon + (outcome === 'VICTORY' ? 1 : 0),
          commanderExp: getEffectiveCommanderExp(prev) + cmdExpGain,
          materials: {
            ...prev.materials,
            coreCrystal: prev.materials.coreCrystal + (outcome === 'VICTORY' ? 8 : 3),
            skillModule: prev.materials.skillModule + (outcome === 'VICTORY' ? 5 : 2),
            gearAlloy: prev.materials.gearAlloy + (outcome === 'VICTORY' ? 6 : 2),
          },
          inventory: gainedRelics.length > 0 ? [...gainedRelics, ...prev.inventory] : prev.inventory,
          raid: {
            ...prev.raid,
            dailyBestScore: boss.schedule === 'DAILY' ? Math.max(prev.raid.dailyBestScore, score) : prev.raid.dailyBestScore,
            weeklyBestScore: boss.schedule === 'WEEKLY' ? Math.max(prev.raid.weeklyBestScore, score) : prev.raid.weeklyBestScore,
            seasonBestScore: boss.schedule === 'SEASON' ? Math.max(prev.raid.seasonBestScore, score) : prev.raid.seasonBestScore,
            totalDamageDealt: prev.raid.totalDamageDealt + damageDealt,
            coopContributionDamage:
              boss.schedule === 'COOP_EVENT'
                ? prev.raid.coopContributionDamage + damageDealt
                : prev.raid.coopContributionDamage,
            attemptsToday: prev.raid.attemptsToday + 1,
          },
          missions: incrementMissionProgress(prev, { raid_attempts: 1 }),
        }));

        if (
          boss.schedule === 'COOP_EVENT' &&
          damageDealt > 0 &&
          authSession?.mode === 'FIREBASE' &&
          authSession.emailVerified
        ) {
          void contributeWorldRaidDamage(authSession, save.playerName, damageDealt)
            .then((nextState) => {
              if (nextState) setWorldRaid(nextState);
            })
            .catch(() => {});
        }

        const mainInfo = dropItem?.mainStat
          ? ` [${RELIC_STAT_LABELS[dropItem.mainStat.key].label} ${formatRelicStatValue(dropItem.mainStat)}]`
          : '';
        showNotice(
          `${secretDrop ? `SECRET RELIC JACKPOT! ${secretDrop.name} (0.002%) · ` : ''}Raid Score: ${score.toLocaleString()} · +${coinGain} Raid Coins · +${gemGain} Gems${
            dropItem ? ` · ได้รับ Relic: ${dropItem.name} (${dropItem.rarity})${mainInfo}` : ''
          }`,
          secretDrop ? 6500 : 3800
        );
      },
    });
  };

  const handleClaimCoopMilestone = (dmgReq: number, coins: number, gems: number) => {
    if (save.raid.coopContributionDamage < dmgReq || save.raid.claimedCoopMilestones.includes(dmgReq)) return;
    soundFx.buff();
    onUpdateSave((prev) => ({
      ...prev,
      raidCoins: prev.raidCoins + coins,
      gems: prev.gems + gems,
      raid: {
        ...prev.raid,
        claimedCoopMilestones: [...prev.raid.claimedCoopMilestones, dmgReq],
      },
    }));
    showNotice(`รับรางวัล Co-op Raid สำเร็จ: +${coins} Raid Coins · +${gems} Gems`);
  };

  const handleBuyRaidShop = (kind: 'SSR' | 'UR' | 'CRYSTAL' | 'SKILL', cost: number) => {
    if (save.raidCoins < cost) return;
    soundFx.buff();
    onUpdateSave((prev) => {
      if (prev.raidCoins < cost) return prev;
      if (kind === 'SSR' || kind === 'UR') {
        const eq = createEquipmentByRarity(kind);
        return { ...prev, raidCoins: prev.raidCoins - cost, inventory: [eq, ...prev.inventory] };
      }
      if (kind === 'CRYSTAL') {
        return {
          ...prev,
          raidCoins: prev.raidCoins - cost,
          materials: { ...prev.materials, coreCrystal: prev.materials.coreCrystal + 12 },
        };
      }
      return {
        ...prev,
        raidCoins: prev.raidCoins - cost,
        materials: { ...prev.materials, skillModule: prev.materials.skillModule + 12 },
      };
    });
    showNotice('แลกของรางวัล Raid Shop สำเร็จ!');
  };

  const leaderboard = useMemo(
    () =>
      buildOnlineLeaderboardRows({
        category: 'RAID',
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
      <section className="flex flex-wrap items-center justify-between gap-3 px-0.5 pb-2 border-b border-white/10">
        <div>
          <div className="text-[11px] font-mono text-rose-300/90">
            04 · ศึกบอส Evolto และ World Boss ออนไลน์
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Skull className="w-5 h-5 text-rose-400" />
            <span>Rider Raid</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
          <ItemAmount id="raidCoin" amount={save.raidCoins} showLabel size={18} />
          <span className="text-slate-400">
            Total DMG <strong className="text-amber-300">{save.raid.totalDamageDealt.toLocaleString()}</strong>
          </span>
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-950/90 border border-emerald-400 px-3.5 py-2 text-xs font-mono text-emerald-200">
          {notice}
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex items-center gap-1.5 bg-[#0B0E1A] p-1.5 border border-[#28314D]">
        {(['ASSAULT', 'RANKING', 'SHOP'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              soundFx.tap();
              setSubTab(t);
            }}
            className={`min-h-[38px] px-4 text-xs font-mono font-bold cursor-pointer ${
              subTab === t ? 'bg-rose-600 text-white' : 'text-slate-300 hover:bg-[#161E35]'
            }`}
          >
            {t === 'ASSAULT' ? 'BOSS ARENA' : t === 'RANKING' ? 'DAMAGE RANKING' : 'RAID SHOP'}
          </button>
        ))}
      </div>

      {subTab === 'ASSAULT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Boss List */}
          <div className="lg:col-span-5 space-y-2">
            {RAID_BOSSES.map((rb) => {
              const sel = rb.id === boss.id;
              return (
                <button
                  key={rb.id}
                  onClick={() => {
                    soundFx.tap();
                    setSelectedBossId(rb.id);
                  }}
                  className={`w-full p-3 border text-left flex items-center gap-3 cursor-pointer ${
                    sel ? 'bg-[#1D1224] border-rose-400 ring-1 ring-rose-400' : 'bg-[#0B0E1A] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="shrink-0 w-12 h-12 bg-[#090B10] border border-rose-500/40 flex items-center justify-center">
                    <PixelSprite enemy={toEnemyDef(rb, 1)} anim="IDLE" size={44} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-mono text-rose-300 uppercase">
                      {rb.schedule === 'COOP_EVENT' ? 'CO-OP WORLD BOSS' : `${rb.schedule} RAID`}
                    </div>
                    <div className="text-sm font-bold text-white truncate">{rb.name}</div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">{rb.mechanicTitle}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Boss Detail & Launch */}
          <div className="lg:col-span-7 bg-[#0B0E1A] border border-rose-500/40 p-4 space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#130D1B] border border-rose-500/30 p-3.5">
              <div className="shrink-0">
                <PixelSprite enemy={toEnemyDef(boss, 1)} anim="IDLE" size={114} />
              </div>
              <div className="space-y-1.5 text-center sm:text-left">
                <div className="text-[10px] font-mono text-amber-300">{boss.subtitle}</div>
                <h3 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {boss.name}
                </h3>
                <div className="bg-[#1D1229] border border-rose-500/40 p-2 text-xs text-rose-100 inline-flex items-start gap-2 text-left">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-300">{boss.mechanicTitle}:</strong> {boss.mechanicDesc}
                  </span>
                </div>
                <div className="text-xs font-mono text-slate-300 pt-1">
                  HP: <strong className="text-rose-300">{Math.round(boss.baseHp * diffMeta.statMult).toLocaleString()}</strong> · REC PWR:{' '}
                  <strong className={teamPower >= boss.recommendedPower * diffMeta.statMult ? 'text-emerald-300' : 'text-rose-300'}>
                    {Math.round(boss.recommendedPower * diffMeta.statMult).toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>

            <div className="bg-[#150C24] border border-fuchsia-500/45 p-3 text-xs space-y-1">
              <div className="font-mono font-bold text-fuchsia-300 uppercase text-[10px]">
                RAID BOSS RELIC DROP POOL
              </div>
              <div className="text-slate-200">
                ชนะบอสเรดการันตีดรอป Kamen Rider Relic ({difficulty === 'EXTREME' ? 'UR' : difficulty === 'HARD' ? 'SSR / UR' : 'SR / SSR'})
              </div>
              <div className="text-fuchsia-200 font-semibold">
                SECRET EXCLUSIVE: Evolto Black Hole Singularity Set · เฉพาะบอสเรดเท่านั้น · อัตราดรอป 0.002%
              </div>
            </div>

            {boss.schedule === 'COOP_EVENT' && (
              <div className="bg-[#12162A] border border-amber-400/50 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-amber-300 font-bold inline-flex items-center gap-1.5">
                    <Globe className="w-4 h-4" />
                    <span>GLOBAL WORLD BOSS HP</span>
                    <span
                      className={`px-1.5 py-0.5 text-[9px] border ${
                        worldRaid.isLive
                          ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-900 border-slate-600 text-slate-300'
                      }`}
                    >
                      {worldRaid.isLive ? 'LIVE SERVER' : 'OFFLINE'}
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-white tabular-nums">
                      {worldRemainingHp.toLocaleString()} / {worldMaxHp.toLocaleString()} ({worldHpPct}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        void refreshWorldRaid(true);
                      }}
                      className="p-1 bg-[#1B2542] hover:bg-[#25335A] border border-white/15 text-sky-200 cursor-pointer"
                      title="รีเฟรช World Boss HP"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="h-3 bg-[#080A12] border border-black overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-rose-600 to-amber-500" style={{ width: `${worldHpPct}%` }} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-cyan-300">
                    ดาเมจร่วมของคุณ: <strong>{save.raid.coopContributionDamage.toLocaleString()}</strong>
                  </span>
                  <span className="text-slate-300">
                    โจมตีรวมทั้งเซิร์ฟ: <strong className="text-amber-300">{worldRaid.totalHits.toLocaleString()}</strong> ครั้ง · ล่าสุด:{' '}
                    <strong className="text-emerald-300">{worldRaid.lastContributorName}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {RAID_COOP_MILESTONES.map((ms) => {
                    const claimed = save.raid.claimedCoopMilestones.includes(ms.damageRequired);
                    const canClaim = save.raid.coopContributionDamage >= ms.damageRequired && !claimed;
                    return (
                      <button
                        key={ms.damageRequired}
                        disabled={!canClaim}
                        onClick={() => handleClaimCoopMilestone(ms.damageRequired, ms.raidCoins, ms.gems)}
                        className={`p-2 border text-left text-[11px] font-mono ${
                          claimed
                            ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300'
                            : canClaim
                              ? 'bg-amber-500 text-[#090B10] border-amber-300 font-bold cursor-pointer'
                              : 'bg-[#0D1120] border-white/10 text-slate-400'
                        }`}
                      >
                        <div>{ms.label}</div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <ItemAmount id="raidCoin" amount={ms.raidCoins} prefix="+" size={14} />
                          <ItemAmount id="gem" amount={ms.gems} prefix="+" size={14} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {(['NORMAL', 'HARD', 'EXTREME'] as DifficultyTier[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => {
                      soundFx.tap();
                      setDifficulty(d);
                    }}
                    className={`min-h-[38px] px-3 text-xs font-mono font-bold border cursor-pointer ${
                      difficulty === d ? DIFFICULTY_META[d].badge : 'bg-[#12172A] border-white/10 text-slate-400'
                    }`}
                  >
                    {DIFFICULTY_META[d].label}
                  </button>
                ))}
              </div>

              <button
                onClick={handleStartRaid}
                className="min-h-[44px] px-6 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-bold text-sm pixel-btn inline-flex items-center gap-2 cursor-pointer"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <Flame className="w-4 h-4" />
                <span>{hasTeam ? 'เข้าปะทะ Raid Boss' : 'จัดทีม Rider ก่อนสู้'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'RANKING' && (
        <section className="bg-[#0B0E1A] border border-[#28314D] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
            <h3 className="text-sm font-bold text-amber-300 inline-flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              <span>อันดับคะแนนความเสียหาย Total Assault (ออนไลน์)</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
              <span>
                Daily: <strong className="text-sky-300">{save.raid.dailyBestScore.toLocaleString()}</strong> · Weekly:{' '}
                <strong className="text-violet-300">{save.raid.weeklyBestScore.toLocaleString()}</strong> · Season:{' '}
                <strong className="text-amber-300">{save.raid.seasonBestScore.toLocaleString()}</strong>
              </span>
              <button
                onClick={() => {
                  soundFx.tap();
                  void refreshRaidRanking(true);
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
            {leaderboard.map((row, idx) => (
              <div
                key={row.id}
                className={`px-3 py-2 border flex items-center justify-between gap-2 text-xs font-mono ${
                  row.isSelf
                    ? 'bg-rose-950/60 border-rose-400 text-amber-200 font-bold'
                    : row.isBot
                      ? 'bg-[#0F1322] border-white/10 text-slate-300'
                      : 'bg-[#121933] border-emerald-500/30 text-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 text-amber-300 font-bold shrink-0">#{idx + 1}</span>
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

      {subTab === 'SHOP' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { id: 'SSR' as const, icon: 'relic' as ItemIconId, title: 'Raid SSR Relic', desc: 'อุปกรณ์ระดับสูงจากศึกบอส', cost: 240 },
            { id: 'UR' as const, icon: 'relic' as ItemIconId, title: 'Raid UR Sovereign Gear', desc: 'อุปกรณ์ระดับสูงสุด UR สำหรับ Rider ตัวหลัก', cost: 580 },
            { id: 'CRYSTAL' as const, icon: 'coreCrystal' as ItemIconId, title: 'Core Crystal ×12', desc: 'ผลึกแกนกลางสำหรับอัปเกรด', cost: 160 },
            { id: 'SKILL' as const, icon: 'skillModule' as ItemIconId, title: 'Skill Module ×12', desc: 'โมดูลเสริมพลังสกิล Rider', cost: 160 },
          ].map((it) => (
            <div key={it.id} className="bg-[#0B0E1A] border border-white/12 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="w-11 h-11 bg-[#141A30] border border-white/10 flex items-center justify-center">
                  <ItemIcon id={it.icon} size={32} />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{it.title}</div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{it.desc}</p>
                </div>
              </div>
              <button
                disabled={save.raidCoins < it.cost}
                onClick={() => handleBuyRaidShop(it.id, it.cost)}
                className="min-h-[40px] px-3 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ItemIcon id="raidCoin" size={16} />
                <span className="tabular-nums">แลก {it.cost}</span>
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};

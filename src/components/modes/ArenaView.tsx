import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bot, Crown, Globe, RefreshCw, Shield, Sparkles, Swords, Trophy, UserCheck } from 'lucide-react';
import { STAGE_BACKGROUNDS } from '../../data/stageBackgrounds';
import { CHARACTER_MAP, CHARACTERS } from '../../data/characters';
import { isCharLocked } from '../../data/contentLocks';
import {
  ARENA_COSMETICS,
  ARENA_LEAGUES,
  ArenaOpponent,
  getArenaLeague,
} from '../../data/modesData';
import { formatRelicStatValue, RELIC_STAT_LABELS } from '../../data/relics';
import { getDisplayRiderName } from '../../data/riderForms';
import { AuthSession } from '../../services/authService';
import {
  OnlinePlayerSnapshot,
  buildArenaChallengers,
  buildOnlineLeaderboardRows,
  fetchOnlinePlayers,
  syncOnlinePlayerSnapshot,
} from '../../services/onlineService';
import { PlayerSaveState, Rarity, RiderFormMode } from '../../types/game';
import { computeTeamPower, createEquipmentByRarity, getEffectiveCommanderExp } from '../../utils/gameLogic';
import { incrementMissionProgress } from '../../utils/missionsLogic';
import { getConflictingTeamHeroId, sanitizeTeamMutualExclusion } from '../../utils/mutekiUnlock';
import { soundFx } from '../../utils/soundFx';
import { ItemAmount, ItemIcon } from '../ItemIcon';
import { ArenaRankIcon } from '../ArenaRankIcon';
import { ModeBattleConfig, RivalRiderEnemy } from '../ModeBattleModal';
import { PixelSprite } from '../PixelSprite';

interface ArenaViewProps {
  save: PlayerSaveState;
  authSession?: AuthSession;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onLaunchBattle: (config: ModeBattleConfig) => void;
  onGoToTeam: () => void;
  onOpenAuthModal?: () => void;
}

export const ArenaView: React.FC<ArenaViewProps> = ({
  save,
  authSession,
  onUpdateSave,
  onLaunchBattle,
  onGoToTeam,
  onOpenAuthModal,
}) => {
  const [subTab, setSubTab] = useState<'MATCH' | 'RANKING' | 'DEFENSE' | 'LEAGUES' | 'SHOP'>('MATCH');
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [realPlayers, setRealPlayers] = useState<OnlinePlayerSnapshot[]>([]);
  const [loadingOnline, setLoadingOnline] = useState(false);
  const [offlineOnline, setOfflineOnline] = useState(false);
  const [includeBotsInRank, setIncludeBotsInRank] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const atkPower = computeTeamPower(save, save.teamIds);
  const defPower = computeTeamPower(save, save.arena.defenseTeamIds);
  const hasAtkTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  const league = getArenaLeague(save.arena.rating);
  const unlockedRiders = CHARACTERS.filter((c) => save.heroes[c.id]?.unlocked && !isCharLocked(c.id));
  const myUid = authSession?.mode === 'FIREBASE' ? authSession.uid : null;

  const loadArenaPlayers = useCallback(
    async (force = false) => {
      setLoadingOnline(true);
      if (authSession?.mode === 'FIREBASE' && authSession.emailVerified) {
        try {
          await syncOnlinePlayerSnapshot(authSession, save, force);
        } catch {
          // Allow opponent fetch to proceed even if snapshot write fails
        }
      }
      try {
        const res = await fetchOnlinePlayers('ARENA', force);
        setRealPlayers(res.players);
        setOfflineOnline(res.offline);
      } catch {
        setOfflineOnline(true);
      } finally {
        setLoadingOnline(false);
      }
    },
    [authSession, save]
  );

  useEffect(() => {
    void loadArenaPlayers(true);
    // Re-sync and reload only when account identity changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authSession?.uid, authSession?.emailVerified]);

  const opponents = useMemo(
    () =>
      buildArenaChallengers({
        realPlayers,
        myUid,
        playerRating: save.arena.rating,
        seed: refreshSeed,
      }),
    [realPlayers, myUid, save.arena.rating, refreshSeed]
  );

  const leaderboardRows = useMemo(
    () =>
      buildOnlineLeaderboardRows({
        category: 'ARENA',
        realPlayers,
        save,
        myUid,
        myDisplayName: authSession?.displayName || save.playerName || 'Commander',
        includeBots: includeBotsInRank,
      }),
    [realPlayers, save, myUid, authSession?.displayName, includeBotsInRank]
  );

  const onlineOthersCount = useMemo(
    () => realPlayers.filter((p) => !myUid || p.uid !== myUid).length,
    [realPlayers, myUid]
  );

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const handleFightOpponent = (opp: ArenaOpponent) => {
    if (!hasAtkTeam) {
      onGoToTeam();
      return;
    }
    soundFx.tap();

    const baseAtk = Math.max(120, Math.round(140 * opp.powerScale + (opp.rating - 950) * 0.12));
    const baseHp = Math.max(800, Math.round(1150 * opp.powerScale + (opp.rating - 950) * 0.9));

    const rivalRiders: RivalRiderEnemy[] =
      opp.defenseUnits && opp.defenseUnits.length > 0
        ? opp.defenseUnits.map((unit, i) => {
            const ch = CHARACTER_MAP[unit.charId] || CHARACTERS[i];
            return {
              uid: `rival-${opp.id}-${i}`,
              charDef: ch,
              hp: Math.max(300, unit.hp),
              atk: Math.max(40, unit.atk),
              def: Math.max(15, unit.def),
              spd: Math.max(60, unit.spd),
              formMode: unit.formMode,
            };
          })
        : opp.charIds.map((id, i) => {
            const ch = CHARACTER_MAP[id] || CHARACTERS[i];
            return {
              uid: `rival-${opp.id}-${i}`,
              charDef: ch,
              hp: Math.round(baseHp * (0.92 + i * 0.08)),
              atk: Math.round(baseAtk * (0.95 + i * 0.07)),
              def: Math.round(55 * opp.powerScale),
              spd: Math.round(ch.baseStats.spd * (0.95 + opp.powerScale * 0.08)),
            };
          });

    onLaunchBattle({
      modeTitle: `RIDER ARENA · SEASON ${save.arena.seasonNumber}`,
      stageTitle: `VS ${opp.commanderName} (${opp.league})`,
      subtitle: `${opp.isBot ? 'คู่ซ้อม [BOT]' : 'ผู้เล่นออนไลน์จริง'} · ชนะรับ +35 Rating & +60 Arena Points`,
      backgroundImage: STAGE_BACKGROUNDS.geatsDgp,
      rivalRiders,
      onCancel: () => {},
      onFinish: ({ outcome }) => {
        if (outcome === 'VICTORY') {
          const ptsGain = 60 + save.arena.streak * 8;
          const ratingGain = 35;
          const gemGain = 35;
          const arenaRarity: Rarity =
            league.league === 'Champion' || league.league === 'Diamond'
              ? 'SSR'
              : league.league === 'Gold' || league.league === 'Silver'
                ? 'SR'
                : 'R';
          const relicDrop = Math.random() < 0.65 ? createEquipmentByRarity(arenaRarity) : null;

          onUpdateSave((prev) => ({
            ...prev,
            arenaPoints: prev.arenaPoints + ptsGain,
            gems: prev.gems + gemGain,
            totalBattlesWon: prev.totalBattlesWon + 1,
            commanderExp: getEffectiveCommanderExp(prev) + 80,
            inventory: relicDrop ? [relicDrop, ...prev.inventory] : prev.inventory,
            arena: {
              ...prev.arena,
              rating: prev.arena.rating + ratingGain,
              wins: prev.arena.wins + 1,
              streak: prev.arena.streak + 1,
            },
            missions: incrementMissionProgress(prev, { arena_matches: 1 }),
          }));
          const statText = relicDrop?.mainStat
            ? ` [${RELIC_STAT_LABELS[relicDrop.mainStat.key].label} ${formatRelicStatValue(relicDrop.mainStat)}]`
            : '';
          showNotice(
            `ชนะ ${opp.commanderName}! +${ratingGain} Rating · +${ptsGain} Arena Points · +200 Rank EXP · +${gemGain} Gems${
              relicDrop ? ` · ได้รับอุปกรณ์: ${relicDrop.name} (${relicDrop.rarity})${statText}` : ''
            }`
          );
        } else {
          onUpdateSave((prev) => ({
            ...prev,
            arenaPoints: prev.arenaPoints + 15,
            arena: {
              ...prev.arena,
              rating: Math.max(900, prev.arena.rating - 15),
              losses: prev.arena.losses + 1,
              streak: 0,
            },
            missions: incrementMissionProgress(prev, { arena_matches: 1 }),
          }));
          showNotice('พ่ายแพ้ใน Arena (-15 Rating · +15 Arena Points)');
        }
      },
    });
  };

  const handleToggleDefenseRider = (slotIdx: number, charId: string) => {
    soundFx.tap();
    const conflictId = getConflictingTeamHeroId(charId);
    const hadConflict = Boolean(conflictId && save.arena.defenseTeamIds.includes(conflictId));
    onUpdateSave((prev) => {
      const nextDef = [...prev.arena.defenseTeamIds];
      const existingIdx = nextDef.indexOf(charId);
      if (existingIdx !== -1 && existingIdx !== slotIdx) {
        nextDef[existingIdx] = nextDef[slotIdx];
      }
      nextDef[slotIdx] = charId;
      return {
        ...prev,
        arena: { ...prev.arena, defenseTeamIds: sanitizeTeamMutualExclusion(nextDef, charId) },
      };
    });
    if (hadConflict) {
      showNotice('ใส่ Ex-Aid และ Hyper Muteki ในทีมป้องกันพร้อมกันไม่ได้ — สลับตัวให้อัตโนมัติ');
    }
  };

  const handleSeasonReset = () => {
    soundFx.ultimate();
    const rewardGems = league.seasonGems;
    onUpdateSave((prev) => ({
      ...prev,
      gems: prev.gems + rewardGems,
      arenaPoints: prev.arenaPoints + 200,
      arena: {
        ...prev.arena,
        rating: Math.max(1000, Math.round(1000 + (prev.arena.rating - 1000) * 0.45)),
        streak: 0,
        seasonNumber: prev.arena.seasonNumber + 1,
      },
    }));
    showNotice(`ปิดซีซัน ${save.arena.seasonNumber} (${league.league}) สำเร็จ! รับ +${rewardGems} Gems & +200 Arena Points`);
  };

  const handleBuyCosmetic = (cosmeticId: string, cost: number) => {
    const owned = save.arena.unlockedCosmetics.includes(cosmeticId);
    if (owned) {
      soundFx.tap();
      onUpdateSave((prev) => ({
        ...prev,
        arena: { ...prev.arena, equippedCosmeticId: cosmeticId },
      }));
      return;
    }
    if (save.arenaPoints < cost) return;
    soundFx.buff();
    onUpdateSave((prev) => ({
      ...prev,
      arenaPoints: prev.arenaPoints - cost,
      arena: {
        ...prev.arena,
        unlockedCosmetics: [...prev.arena.unlockedCosmetics, cosmeticId],
        equippedCosmeticId: cosmeticId,
      },
    }));
    showNotice('ปลดล็อกและสวมใส่ของตกแต่งพิเศษสำเร็จ!');
  };

  const handleBuyArenaItem = (kind: 'GEMS' | 'SSR', cost: number) => {
    if (save.arenaPoints < cost) return;
    soundFx.buff();
    onUpdateSave((prev) => {
      if (prev.arenaPoints < cost) return prev;
      if (kind === 'GEMS') return { ...prev, arenaPoints: prev.arenaPoints - cost, gems: prev.gems + 160 };
      const eq = createEquipmentByRarity('SSR');
      return { ...prev, arenaPoints: prev.arenaPoints - cost, inventory: [eq, ...prev.inventory] };
    });
    showNotice('แลกของรางวัล Arena Shop สำเร็จ!');
  };

  const activeCosmetic = ARENA_COSMETICS.find((c) => c.id === save.arena.equippedCosmeticId) || ARENA_COSMETICS[0];

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3 px-0.5 pb-2 border-b border-white/10">
        <div>
          <div className="text-[11px] font-mono text-amber-300/90">
            05 · สนามประลองซีซัน {save.arena.seasonNumber} · {activeCosmetic.badge}
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>Rider Arena</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
          <span className={`font-bold inline-flex items-center gap-1.5 ${league.color.replace(/bg-\S+|border-\S+/g, '')}`}>
            <ArenaRankIcon league={league.league} size={26} />
            <span>{league.league} · {save.arena.rating} pts</span>
          </span>
          <ItemAmount id="arenaPoint" amount={save.arenaPoints} showLabel size={18} />
          <span className="text-slate-400">
            W/L <strong className="text-emerald-300">{save.arena.wins}</strong>/{save.arena.losses}
          </span>
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-950/90 border border-emerald-400 px-3.5 py-2 text-xs font-mono text-emerald-200">
          {notice}
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[#0B0E1A] p-1.5 border border-[#28314D]">
        {(['MATCH', 'RANKING', 'DEFENSE', 'LEAGUES', 'SHOP'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              soundFx.tap();
              setSubTab(t);
            }}
            className={`min-h-[38px] px-4 text-xs font-mono font-bold cursor-pointer ${
              subTab === t ? 'bg-amber-500 text-[#090B14]' : 'text-slate-300 hover:bg-[#161E35]'
            }`}
          >
            {t === 'MATCH'
              ? 'CHALLENGERS'
              : t === 'RANKING'
                ? 'อันดับออนไลน์'
                : t === 'DEFENSE'
                  ? 'ATK & DEF TEAMS'
                  : t === 'LEAGUES'
                    ? 'LEAGUES & SEASON'
                    : 'ARENA SHOP & COSMETICS'}
          </button>
        ))}
      </div>

      {subTab === 'MATCH' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#101628] border border-white/10 p-3 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                ทีมโจมตี (Attack Team PWR): <strong className="text-amber-300">{atkPower.toLocaleString()}</strong> · Win Streak:{' '}
                <strong className="text-emerald-300">{save.arena.streak}</strong>
              </span>
              <span
                className={`px-2 py-0.5 border text-[10px] inline-flex items-center gap-1 ${
                  offlineOnline
                    ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                    : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>
                  {offlineOnline
                    ? 'ออฟไลน์ (ใช้ [BOT] ชั่วคราว)'
                    : `ผู้เล่นจริงออนไลน์ ${onlineOthersCount} คน`}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              {(!authSession || authSession.mode !== 'FIREBASE' || !authSession.emailVerified) && onOpenAuthModal && (
                <button
                  onClick={() => {
                    soundFx.tap();
                    onOpenAuthModal();
                  }}
                  className="px-2.5 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[11px] font-bold cursor-pointer"
                >
                  ล็อกอินเพื่อส่งทีมขึ้นอันดับจริง
                </button>
              )}
              <button
                onClick={() => {
                  soundFx.tap();
                  setRefreshSeed((s) => s + 1);
                  void loadArenaPlayers(true);
                }}
                disabled={loadingOnline}
                className="px-3 py-1.5 bg-[#1B2542] hover:bg-[#25335A] border border-white/15 text-sky-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingOnline ? 'animate-spin' : ''}`} />
                <span>รีเฟรชคู่แข่ง</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {opponents.map((opp) => (
              <div key={opp.id} className="bg-[#0B0E1A] border border-[#28314D] p-3.5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-amber-300">
                      <span
                        className={`px-1.5 py-0.5 border font-bold inline-flex items-center gap-1 ${
                          opp.isBot
                            ? 'bg-slate-900 border-slate-600 text-slate-300'
                            : 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                        }`}
                      >
                        {opp.isBot ? <Bot className="w-2.5 h-2.5" /> : <UserCheck className="w-2.5 h-2.5" />}
                        <span>{opp.isBot ? 'BOT' : 'ONLINE'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ArenaRankIcon league={opp.league} size={18} />
                        <span>
                          {opp.league} · [{opp.cosmeticBadge}] · LV {opp.level}
                        </span>
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white truncate mt-0.5">{opp.commanderName}</div>
                    {!opp.isBot && (opp.defensePower || opp.wins !== undefined) && (
                      <div className="text-[10px] font-mono text-slate-400">
                        DEF PWR {(opp.defensePower || 0).toLocaleString()} · W/L {opp.wins ?? 0}/{opp.losses ?? 0}
                      </div>
                    )}
                  </div>
                  <div className="text-xs font-mono text-sky-300 font-bold shrink-0">{opp.rating} PTS</div>
                </div>

                <div className="flex items-center justify-around bg-[#111629] border border-white/10 p-2">
                  {opp.charIds.map((id, i) => {
                    const ch = CHARACTER_MAP[id] || CHARACTERS[i];
                    const formMode: RiderFormMode = opp.defenseUnits?.[i]?.formMode === 'FINAL' ? 'FINAL' : 'BASE';
                    return (
                      <div key={`${opp.id}-${i}`} className="flex flex-col items-center">
                        <PixelSprite character={ch} mode="BATTLE" anim="IDLE" size={46} flipX formMode={formMode} />
                        <span className="text-[9px] font-mono text-slate-300 truncate max-w-[70px]">
                          {getDisplayRiderName(ch, formMode)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => handleFightOpponent(opp)}
                  className="w-full min-h-[40px] bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-[#090B14] font-bold text-xs pixel-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  <span>{hasAtkTeam ? 'ท้าประลอง 3v3' : 'จัดทีมโจมตีก่อนประลอง'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'RANKING' && (
        <section className="bg-[#0B0E1A] border border-[#28314D] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div>
              <h3 className="text-sm font-bold text-amber-300 inline-flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                <span>อันดับ Arena ออนไลน์ · ซีซัน {save.arena.seasonNumber}</span>
              </h3>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                ผู้เล่นจริงที่บันทึกไว้ {realPlayers.length} คน · สามารถสลับซ่อน/แสดง [BOT] ได้
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <button
                onClick={() => {
                  soundFx.tap();
                  setIncludeBotsInRank((v) => !v);
                }}
                className={`px-2.5 py-1.5 border font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                  includeBotsInRank
                    ? 'bg-slate-900 border-slate-600 text-slate-200'
                    : 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>{includeBotsInRank ? 'แสดงผู้เล่นจริง + [BOT]' : 'เฉพาะผู้เล่นจริง'}</span>
              </button>
              <button
                onClick={() => {
                  soundFx.tap();
                  void loadArenaPlayers(true);
                }}
                disabled={loadingOnline}
                className="px-2.5 py-1.5 bg-[#1B2542] hover:bg-[#25335A] border border-white/15 text-sky-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingOnline ? 'animate-spin' : ''}`} />
                <span>รีเฟรช</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            {leaderboardRows.map((row, idx) => (
              <div
                key={row.id}
                className={`px-3 py-2 border flex items-center justify-between gap-2 text-xs font-mono ${
                  row.isSelf
                    ? 'bg-amber-950/45 border-amber-400 text-amber-100 font-bold'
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
                  <span className="hidden sm:inline text-[10px] text-slate-400 shrink-0">· {row.subLabel}</span>
                </div>
                <span className="tabular-nums text-sky-300 shrink-0 inline-flex items-center gap-1.5">
                  <ArenaRankIcon league={getArenaLeague(row.score).league} size={20} />
                  <span>{row.score.toLocaleString()} PTS</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'DEFENSE' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#0B0E1A] border border-amber-500/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-300 inline-flex items-center gap-1.5">
                <Swords className="w-4 h-4" /> ทีมโจมตี (Attack Team)
              </h3>
              <span className="text-xs font-mono text-amber-300">PWR {atkPower.toLocaleString()}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {save.teamIds.map((id, idx) => {
                const ch = id ? CHARACTER_MAP[id] : null;
                const prog = id ? save.heroes[id] : null;
                const fm: RiderFormMode = prog?.formUnlocked && prog?.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
                return (
                  <div key={idx} className="bg-[#111629] border border-white/10 p-2 text-center flex flex-col items-center">
                    {ch ? (
                      <>
                        <PixelSprite character={ch} mode="BATTLE" anim="IDLE" size={56} formMode={fm} />
                        <div className="text-[11px] font-bold text-white truncate w-full">{getDisplayRiderName(ch, fm)}</div>
                      </>
                    ) : (
                      <div className="py-6 text-[11px] text-slate-500">ว่าง</div>
                    )}
                  </div>
                );
              })}
            </div>
            <button
              onClick={onGoToTeam}
              className="w-full min-h-[38px] bg-[#1C2544] hover:bg-[#26325C] border border-amber-400/50 text-amber-200 text-xs font-bold cursor-pointer"
            >
              ปรับเปลี่ยนทีมโจมตีในหน้า TEAM
            </button>
          </div>

          <div className="bg-[#0B0E1A] border border-sky-500/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-sky-300 inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4" /> ทีมป้องกัน (Defense Team)
              </h3>
              <span className="text-xs font-mono text-sky-300">PWR {defPower.toLocaleString()}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {save.arena.defenseTeamIds.map((id, idx) => {
                const ch = id ? CHARACTER_MAP[id] : null;
                const prog = id ? save.heroes[id] : null;
                const fm: RiderFormMode = prog?.formUnlocked && prog?.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
                return (
                  <div key={idx} className="bg-[#111629] border border-white/10 p-2 text-center space-y-1.5">
                    <div className="flex justify-center">
                      {ch ? <PixelSprite character={ch} mode="BATTLE" anim="IDLE" size={50} formMode={fm} /> : <div className="h-[50px] flex items-center text-[10px] text-slate-500">ว่าง</div>}
                    </div>
                    <select
                      value={id || ''}
                      onChange={(e) => e.target.value && handleToggleDefenseRider(idx, e.target.value)}
                      className="w-full bg-[#090C16] border border-white/15 text-[10px] text-white p-1"
                    >
                      <option value="">เลือก Rider</option>
                      {unlockedRiders.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
            <button
              onClick={() =>
                onUpdateSave((prev) => ({
                  ...prev,
                  arena: { ...prev.arena, defenseTeamIds: [...prev.teamIds] },
                }))
              }
              className="w-full min-h-[38px] bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold pixel-btn cursor-pointer"
            >
              คัดลอกทีมโจมตีมาเป็นทีมป้องกัน
            </button>
          </div>
        </div>
      )}

      {subTab === 'LEAGUES' && (
        <section className="bg-[#0B0E1A] border border-[#28314D] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div>
              <h3 className="text-sm font-bold text-amber-300">ลีกการแข่งขัน &amp; รีเซ็ตซีซัน</h3>
              <p className="text-xs text-slate-400">ไต่อันดับจาก Bronze สู่ Champion เพื่อรับ Gems ประจำซีซัน</p>
            </div>
            <button
              onClick={handleSeasonReset}
              className="min-h-[38px] px-4 bg-gradient-to-r from-amber-500 to-rose-600 text-white text-xs font-bold pixel-btn cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>รับรางวัลจบซีซัน {save.arena.seasonNumber}</span>
              <ItemIcon id="gemCluster" size={16} />
              <span className="font-mono tabular-nums">+{league.seasonGems}</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {ARENA_LEAGUES.map((lg) => {
              const current = lg.league === league.league;
              return (
                <div
                  key={lg.league}
                  className={`relative p-3 border flex flex-col items-center text-center gap-1.5 ${lg.color} ${current ? 'ring-2 ring-amber-300' : 'opacity-85'}`}
                >
                  {current && (
                    <Crown className="absolute top-2 right-2 w-4 h-4 text-amber-300" />
                  )}
                  <ArenaRankIcon
                    league={lg.league}
                    size={56}
                    className={`w-12 h-12 sm:w-14 sm:h-14 ${current ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]' : ''}`}
                  />
                  <div className="text-sm font-bold leading-tight">{lg.league}</div>
                  <div className="text-[11px] font-mono opacity-90">{lg.minRating}+ PTS</div>
                  <div className="text-[11px] font-mono text-sky-200 inline-flex items-center gap-1 tabular-nums">
                    <span>Season:</span>
                    <ItemIcon id="gemCluster" size={14} />
                    <span>+{lg.seasonGems}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {subTab === 'SHOP' && (
        <div className="space-y-4">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ARENA_COSMETICS.map((cos) => {
              const owned = save.arena.unlockedCosmetics.includes(cos.id);
              const equipped = save.arena.equippedCosmeticId === cos.id;
              return (
                <div key={cos.id} className={`bg-[#0B0E1A] border-2 ${cos.borderClass} p-4 flex flex-col justify-between gap-3`}>
                  <div>
                    <div className="text-[10px] font-mono text-amber-300">COSMETIC FRAME · [{cos.badge}]</div>
                    <div className="text-sm font-bold text-white inline-flex items-center gap-1.5 mt-1">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>{cos.name}</span>
                    </div>
                  </div>
                  <button
                    disabled={!owned && save.arenaPoints < cos.cost}
                    onClick={() => handleBuyCosmetic(cos.id, cos.cost)}
                    className="min-h-[38px] px-3 bg-amber-500 hover:bg-amber-400 text-[#090B14] text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    {equipped ? (
                      'กำลังสวมใส่'
                    ) : owned ? (
                      'สวมใส่กรอบนี้'
                    ) : (
                      <>
                        <span>ปลดล็อก</span>
                        <ItemIcon id="arenaPoint" size={15} />
                        <span className="font-mono tabular-nums">{cos.cost}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#0B0E1A] border border-amber-500/40 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ItemIcon id="gemCluster" size={34} />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">160 Rider Gems</div>
                  <div className="text-xs text-slate-400">แลกด้วย Arena Points</div>
                </div>
              </div>
              <button
                disabled={save.arenaPoints < 180}
                onClick={() => handleBuyArenaItem('GEMS', 180)}
                className="min-h-[38px] px-4 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
              >
                <ItemIcon id="arenaPoint" size={15} />
                <span className="font-mono tabular-nums">180</span>
              </button>
            </div>
            <div className="bg-[#0B0E1A] border border-amber-500/40 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ItemIcon id="relic" size={34} />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">Gladiator SSR Relic</div>
                  <div className="text-xs text-slate-400">อุปกรณ์ระดับ SSR สำหรับสาย PvP</div>
                </div>
              </div>
              <button
                disabled={save.arenaPoints < 350}
                onClick={() => handleBuyArenaItem('SSR', 350)}
                className="min-h-[38px] px-4 bg-amber-500 hover:bg-amber-400 text-[#090B14] text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
              >
                <ItemIcon id="arenaPoint" size={15} />
                <span className="font-mono tabular-nums">350</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

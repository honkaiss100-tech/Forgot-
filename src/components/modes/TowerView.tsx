import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Bot, Building2, CheckCircle2, Crown, Lock, RefreshCw, Sparkles, Swords, Trophy, UserCheck } from 'lucide-react';
import { getTowerFloorInfo } from '../../data/modesData';
import { formatRelicStatValue, RELIC_STAT_LABELS } from '../../data/relics';
import { AuthSession } from '../../services/authService';
import {
  OnlinePlayerSnapshot,
  buildOnlineLeaderboardRows,
  fetchOnlinePlayers,
} from '../../services/onlineService';
import { EquipmentItem, PlayerSaveState, Rarity } from '../../types/game';
import { computeTeamPower, createEquipmentByRarity, getEffectiveCommanderExp } from '../../utils/gameLogic';
import { incrementMissionProgress } from '../../utils/missionsLogic';
import { soundFx } from '../../utils/soundFx';
import { ItemAmount, ItemIcon, ItemIconId } from '../ItemIcon';
import { ModeBattleConfig } from '../ModeBattleModal';
import { PixelSprite } from '../PixelSprite';

interface TowerViewProps {
  save: PlayerSaveState;
  authSession?: AuthSession;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onLaunchBattle: (config: ModeBattleConfig) => void;
  onGoToTeam: () => void;
}

export const TowerView: React.FC<TowerViewProps> = ({
  save,
  authSession,
  onUpdateSave,
  onLaunchBattle,
  onGoToTeam,
}) => {
  const nextChallengeFloor = Math.min(100, save.tower.highestFloor + 1);
  const [selectedZone, setSelectedZone] = useState(Math.ceil(nextChallengeFloor / 10));
  const [selectedFloor, setSelectedFloor] = useState(nextChallengeFloor);
  const [subTab, setSubTab] = useState<'CLIMB' | 'CHALLENGE' | 'SHOP'>('CLIMB');
  const [notice, setNotice] = useState<string | null>(null);
  const [realPlayers, setRealPlayers] = useState<OnlinePlayerSnapshot[]>([]);
  const [loadingRanking, setLoadingRanking] = useState(false);

  const teamPower = computeTeamPower(save);
  const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
  const floorInfo = getTowerFloorInfo(selectedFloor);
  const myUid = authSession?.mode === 'FIREBASE' ? authSession.uid : null;

  const refreshTowerRanking = useCallback(async (force = false) => {
    setLoadingRanking(true);
    try {
      const res = await fetchOnlinePlayers('TOWER', force);
      setRealPlayers(res.players);
    } catch {
      // fallback gracefully
    } finally {
      setLoadingRanking(false);
    }
  }, []);

  useEffect(() => {
    if (subTab === 'CHALLENGE') {
      void refreshTowerRanking(false);
    }
  }, [subTab, refreshTowerRanking]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const zoneFloors = Array.from({ length: 10 }, (_, idx) => (selectedZone - 1) * 10 + idx + 1);
  const canFightFloor = selectedFloor <= save.tower.highestFloor + 1;

  const handleChallengeFloor = () => {
    if (!hasTeam) {
      onGoToTeam();
      return;
    }
    if (!canFightFloor) return;
    soundFx.tap();

    const f = floorInfo.floor;
    onLaunchBattle({
      modeTitle: `RIDER TOWER · FLOOR ${f}/100 (ZONE ${floorInfo.zone})`,
      stageTitle: floorInfo.isBossFloor ? `ชั้นที่ ${f} · ${floorInfo.enemies[1]?.name || 'Zone Boss'}` : `ชั้นที่ ${f} · Ascent Trial`,
      subtitle: floorInfo.specialCondition || undefined,
      backgroundImage: floorInfo.backgroundImage,
      enemies: floorInfo.enemies,
      startEnergyBonus: !floorInfo.isBossFloor && f % 5 === 0 ? 25 : 0,
      heroAtkModPct: !floorInfo.isBossFloor && f % 3 === 0 ? 15 : 0,
      heroDefModPct: !floorInfo.isBossFloor && f % 3 === 0 ? -10 : 0,
      onCancel: () => {},
      onFinish: ({ outcome }) => {
        if (outcome === 'VICTORY') {
          const isNewClear = f > save.tower.highestFloor;
          const rw = floorInfo.rewards;
          const medalGain = isNewClear ? rw.towerMedals : Math.round(rw.towerMedals * 0.25);
          const gemGain = isNewClear ? rw.gems : 0;
          let drop: EquipmentItem | null = null;
          if (floorInfo.isBossFloor) {
            const bossRarity: Rarity = f >= 60 ? 'UR' : f >= 30 ? 'SSR' : 'SR';
            drop = createEquipmentByRarity(bossRarity);
          } else if (Math.random() < 0.65) {
            const floorRarity: Rarity = f >= 70 ? 'SSR' : f >= 30 ? 'SR' : 'R';
            drop = createEquipmentByRarity(floorRarity);
          }

          const cmdExpGain = 90 + f * 4;
          onUpdateSave((prev) => ({
            ...prev,
            towerMedals: prev.towerMedals + medalGain,
            gems: prev.gems + gemGain,
            gold: prev.gold + rw.gold,
            totalBattlesWon: prev.totalBattlesWon + 1,
            commanderExp: getEffectiveCommanderExp(prev) + cmdExpGain,
            materials: {
              ...prev.materials,
              coreCrystal: prev.materials.coreCrystal + rw.coreCrystal,
            },
            inventory: drop ? [drop, ...prev.inventory] : prev.inventory,
            tower: {
              ...prev.tower,
              highestFloor: Math.max(prev.tower.highestFloor, f),
              seasonBestFloor: Math.max(prev.tower.seasonBestFloor, f),
            },
            missions: incrementMissionProgress(prev, { tower_clears: 1 }),
          }));

          if (isNewClear && f < 100) {
            const nxt = f + 1;
            setSelectedFloor(nxt);
            setSelectedZone(Math.ceil(nxt / 10));
          }

          const statText = drop?.mainStat
            ? ` [${RELIC_STAT_LABELS[drop.mainStat.key].label} ${formatRelicStatValue(drop.mainStat)}]`
            : '';
          showNotice(
            `ผ่านชั้น ${f} สำเร็จ! +${medalGain} Tower Medals · +${rw.gold} Gold · +${cmdExpGain} Rank EXP${
              gemGain > 0 ? ` · +${gemGain} Gems` : ''
            }${drop ? ` · ได้รับอุปกรณ์: ${drop.name} (${drop.rarity})${statText}` : ''}`
          );
        }
      },
    });
  };

  const handleBuyTowerShop = (kind: 'GEMS' | 'SSR' | 'CRYSTAL' | 'SKILL' | 'CATALYST', cost: number) => {
    if (save.towerMedals < cost) return;
    soundFx.buff();
    onUpdateSave((prev) => {
      if (prev.towerMedals < cost) return prev;
      if (kind === 'GEMS') return { ...prev, towerMedals: prev.towerMedals - cost, gems: prev.gems + 160 };
      if (kind === 'SSR') {
        const eq = createEquipmentByRarity('SSR');
        return { ...prev, towerMedals: prev.towerMedals - cost, inventory: [eq, ...prev.inventory] };
      }
      if (kind === 'CRYSTAL') {
        return {
          ...prev,
          towerMedals: prev.towerMedals - cost,
          materials: { ...prev.materials, coreCrystal: prev.materials.coreCrystal + 10 },
        };
      }
      if (kind === 'CATALYST') {
        return {
          ...prev,
          towerMedals: prev.towerMedals - cost,
          materials: { ...prev.materials, formCatalyst: (prev.materials.formCatalyst || 0) + 1 },
        };
      }
      return {
        ...prev,
        towerMedals: prev.towerMedals - cost,
        materials: { ...prev.materials, skillModule: prev.materials.skillModule + 10 },
      };
    });
    showNotice(
      kind === 'CATALYST'
        ? 'แลก Hyper Form Catalyst ×1 สำเร็จ! นำไปปลดล็อกการเปลี่ยนร่างได้ที่หน้า Riders'
        : 'แลกของรางวัล Tower Medal Shop สำเร็จ!'
    );
  };

  const seasonRanking = useMemo(
    () =>
      buildOnlineLeaderboardRows({
        category: 'TOWER',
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
          <div className="text-[11px] font-mono text-cyan-300/90">
            07 · หอคอยไรเดอร์ 100 ชั้น
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Building2 className="w-5 h-5 text-cyan-300" />
            <span>Rider Tower</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
          <span className="text-slate-300">
            ชั้นสูงสุด <strong className="text-cyan-300">{save.tower.highestFloor}/100</strong>
          </span>
          <ItemAmount id="towerMedal" amount={save.towerMedals} showLabel size={18} />
          <ItemAmount id="formCatalyst" amount={save.materials.formCatalyst || 0} showLabel size={18} />
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-950/90 border border-emerald-400 px-3.5 py-2 text-xs font-mono text-emerald-200">
          {notice}
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex items-center gap-1.5 bg-[#0B0E1A] p-1.5 border border-[#28314D]">
        {(['CLIMB', 'CHALLENGE', 'SHOP'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              soundFx.tap();
              setSubTab(t);
            }}
            className={`min-h-[38px] px-4 text-xs font-mono font-bold cursor-pointer ${
              subTab === t ? 'bg-cyan-500 text-[#090B14]' : 'text-slate-300 hover:bg-[#161E35]'
            }`}
          >
            {t === 'CLIMB' ? '100 FLOORS' : t === 'CHALLENGE' ? 'SEASON CHALLENGE' : 'TOWER SHOP'}
          </button>
        ))}
      </div>

      {subTab === 'CLIMB' && (
        <div className="space-y-3">
          {/* Zone Selector 1..10 */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {Array.from({ length: 10 }, (_, idx) => idx + 1).map((z) => {
              const startF = (z - 1) * 10 + 1;
              const endF = z * 10;
              const active = selectedZone === z;
              return (
                <button
                  key={z}
                  onClick={() => {
                    soundFx.tap();
                    setSelectedZone(z);
                    setSelectedFloor(Math.min(endF, Math.max(startF, save.tower.highestFloor + 1)));
                  }}
                  className={`py-2 px-1 border text-[10px] font-mono font-bold cursor-pointer ${
                    active
                      ? 'bg-cyan-500 text-[#090B14] border-cyan-200'
                      : 'bg-[#0B0E1A] text-slate-300 border-white/10 hover:border-cyan-400/50'
                  }`}
                >
                  F{startF}-{endF}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 10 Floors in Selected Zone */}
            <div className="lg:col-span-5 bg-[#0B0E1A] border border-[#28314D] p-3 space-y-1.5">
              {zoneFloors.map((f) => {
                const cleared = f <= save.tower.highestFloor;
                const unlocked = f <= save.tower.highestFloor + 1;
                const isBoss = f % 10 === 0;
                const sel = f === selectedFloor;
                return (
                  <button
                    key={f}
                    onClick={() => {
                      soundFx.tap();
                      setSelectedFloor(f);
                    }}
                    className={`w-full px-3 py-2 border flex items-center justify-between text-xs font-mono cursor-pointer ${
                      sel
                        ? 'bg-[#14223B] border-cyan-400 text-white'
                        : cleared
                          ? 'bg-emerald-950/25 border-emerald-600/40 text-emerald-200'
                          : unlocked
                            ? 'bg-[#12172A] border-amber-400/50 text-amber-200'
                            : 'bg-[#0C0F1C] border-white/10 text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 font-bold">
                      {isBoss ? <Crown className="w-3.5 h-3.5 text-rose-400" /> : <Sparkles className="w-3.5 h-3.5 text-cyan-300" />}
                      <span>FLOOR {f} {isBoss ? '(EVOLTO BOSS)' : ''}</span>
                    </span>
                    {cleared ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : unlocked ? (
                      <span className="text-[10px] text-amber-300">READY</span>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Floor Tactical Briefing */}
            <div className="lg:col-span-7 bg-[#0B0E1A] border border-cyan-500/40 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono text-cyan-300">ZONE {floorInfo.zone} · FLOOR {floorInfo.floor}</div>
                    <h3 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                      {floorInfo.isBossFloor ? `ชั้นบอสที่ ${floorInfo.floor} · Evolto Sovereign` : `ชั้นที่ ${floorInfo.floor} · Tower Trial`}
                    </h3>
                  </div>
                  <div className="text-xs font-mono">
                    REC PWR:{' '}
                    <strong className={teamPower >= floorInfo.recommendedPower ? 'text-emerald-300' : 'text-rose-300'}>
                      {floorInfo.recommendedPower.toLocaleString()}
                    </strong>
                  </div>
                </div>

                {floorInfo.specialCondition && (
                  <div className="bg-[#191433] border border-violet-500/40 p-2.5 text-xs text-violet-200">
                    เงื่อนไขชั้นนี้: {floorInfo.specialCondition}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {floorInfo.enemies.map((en) => (
                    <div key={en.id} className="bg-[#11172B] border border-white/10 p-2.5 flex items-center gap-3">
                      <PixelSprite enemy={en} anim="IDLE" size={en.isBoss ? 60 : 44} />
                      <div className="text-xs">
                        <div className="font-bold text-white">{en.name}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          LV{en.level} · HP {en.hp.toLocaleString()} · ATK {en.atk}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono text-xs">
                  <div className="bg-[#12182D] border border-white/10 p-2 flex flex-col items-center gap-1">
                    <ItemIcon id="towerMedal" size={20} />
                    <div className="font-bold text-amber-300 tabular-nums">+{floorInfo.rewards.towerMedals}</div>
                  </div>
                  <div className="bg-[#12182D] border border-white/10 p-2 flex flex-col items-center gap-1">
                    <ItemIcon id="gem" size={20} />
                    <div className="font-bold text-sky-300 tabular-nums">+{floorInfo.rewards.gems}</div>
                  </div>
                  <div className="bg-[#12182D] border border-white/10 p-2 flex flex-col items-center gap-1">
                    <ItemIcon id="gold" size={20} />
                    <div className="font-bold text-yellow-200 tabular-nums">+{floorInfo.rewards.gold}</div>
                  </div>
                  <div className="bg-[#12182D] border border-white/10 p-2 flex flex-col items-center gap-1">
                    <ItemIcon id="coreCrystal" size={20} />
                    <div className="font-bold text-cyan-300 tabular-nums">+{floorInfo.rewards.coreCrystal}</div>
                  </div>
                </div>
              </div>

              <button
                disabled={!canFightFloor}
                onClick={handleChallengeFloor}
                className="w-full min-h-[44px] bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm pixel-btn inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <Swords className="w-4 h-4" />
                <span>
                  {!canFightFloor
                    ? `ต้องผ่านชั้น ${floorInfo.floor - 1} ก่อน`
                    : hasTeam
                      ? `ท้าทายชั้นที่ ${floorInfo.floor}`
                      : 'จัดทีม Rider ก่อนปีนหอคอย'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'CHALLENGE' && (
        <section className="bg-[#0B0E1A] border border-[#28314D] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
            <h3 className="text-sm font-bold text-amber-300 inline-flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              <span>Tower Challenge · อันดับประจำซีซัน (ออนไลน์)</span>
            </h3>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <span>สถิติสูงสุดของคุณ: ชั้น {save.tower.seasonBestFloor}</span>
              <button
                onClick={() => {
                  soundFx.tap();
                  void refreshTowerRanking(true);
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
            {seasonRanking.map((row, idx) => (
              <div
                key={row.id}
                className={`px-3 py-2 border flex items-center justify-between gap-2 text-xs font-mono ${
                  row.isSelf
                    ? 'bg-cyan-950/60 border-cyan-400 text-amber-200 font-bold'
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
                <span className="tabular-nums shrink-0">FLOOR {row.score}/100</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'SHOP' && (
        <div className="space-y-3">
          <div className="bg-amber-950/35 border border-amber-500/45 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-amber-200">
              <strong className="text-amber-300">TOWER EXCLUSIVE:</strong> ไอเทมปลดล็อกการเปลี่ยนร่าง (Hyper Form Catalyst) มีวางจำหน่ายเฉพาะในร้านค้าโหมด Rider Tower เท่านั้น
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-amber-300 font-bold">
              <span>ในคลัง:</span>
              <ItemAmount id="formCatalyst" amount={save.materials.formCatalyst || 0} size={18} />
            </span>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              {
                id: 'CATALYST' as const,
                icon: 'formCatalyst' as ItemIconId,
                title: 'Hyper Form Catalyst ×1',
                desc: 'ปลดล็อกร่างขั้นสุดยอด (Final Form) ให้ Kamen Rider 1 คน',
                cost: 220,
                highlight: true,
              },
              { id: 'GEMS' as const, icon: 'gemCluster' as ItemIconId, title: '160 Rider Gems', desc: 'เพชรสุ่มกาชาตัวละคร', cost: 120, highlight: false },
              { id: 'SSR' as const, icon: 'relic' as ItemIconId, title: 'Tower SSR Relic', desc: 'อุปกรณ์ SSR ประจำหอคอย', cost: 280, highlight: false },
              { id: 'CRYSTAL' as const, icon: 'coreCrystal' as ItemIconId, title: 'Core Crystal ×10', desc: 'ผลึกอัปเกรดระดับสูง', cost: 110, highlight: false },
              { id: 'SKILL' as const, icon: 'skillModule' as ItemIconId, title: 'Skill Module ×10', desc: 'โมดูลอัปเกรดสกิล', cost: 110, highlight: false },
            ].map((it) => (
              <div
                key={it.id}
                className={`p-4 flex flex-col justify-between gap-3 border ${
                  it.highlight
                    ? 'bg-gradient-to-b from-amber-950/45 to-[#0B0E1A] border-amber-400/60'
                    : 'bg-[#0B0E1A] border-white/12'
                }`}
              >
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
                  disabled={save.towerMedals < it.cost}
                  onClick={() => handleBuyTowerShop(it.id, it.cost)}
                  className={`min-h-[40px] px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer ${
                    it.highlight
                      ? 'bg-amber-500 hover:bg-amber-400 text-[#090B14]'
                      : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                  }`}
                >
                  <ItemIcon id="towerMedal" size={16} />
                  <span className="tabular-nums">แลก {it.cost}</span>
                </button>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
};

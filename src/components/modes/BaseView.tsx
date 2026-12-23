import React, { useEffect, useState } from 'react';
import { ArrowUpCircle, BatteryCharging, Cpu, FlaskConical, Hammer, Home, PackageCheck, Send, Wrench } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { isCharLocked } from '../../data/contentLocks';
import {
  BASE_BUILDINGS,
  DISPATCH_MISSIONS,
  RESEARCH_TECHS,
  WORKSHOP_RECIPES,
} from '../../data/modesData';
import { formatRelicStatValue, RELIC_STAT_LABELS } from '../../data/relics';
import { BaseBuildingId, PlayerSaveState, Rarity, ResearchTechId } from '../../types/game';
import { calculateBaseOfflineProduction, createEquipmentByRarity } from '../../utils/gameLogic';
import { soundFx } from '../../utils/soundFx';
import { incrementMissionProgress } from '../../utils/missionsLogic';
import { ItemAmount, ItemIcon } from '../ItemIcon';

interface BaseViewProps {
  save: PlayerSaveState;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
}

export const BaseView: React.FC<BaseViewProps> = ({ save, onUpdateSave }) => {
  const [subTab, setSubTab] = useState<'FACILITIES' | 'RESEARCH' | 'WORKSHOP' | 'DISPATCH'>('FACILITIES');
  const [selectedDispatchId, setSelectedDispatchId] = useState(DISPATCH_MISSIONS[0].id);
  const [selectedRiders, setSelectedRiders] = useState<string[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const prod = calculateBaseOfflineProduction(save.base);
  const ccLevel = save.base.buildings.commandCenter || 1;
  const unlockedRiders = CHARACTERS.filter((c) => save.heroes[c.id]?.unlocked && !isCharLocked(c.id));
  const busyRiderIds = new Set(save.base.dispatches.flatMap((d) => d.riderIds));

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const handleCollectAll = () => {
    soundFx.buff();
    onUpdateSave((prev) => {
      const p = calculateBaseOfflineProduction(prev.base);
      return {
        ...prev,
        gold: prev.gold + p.gold,
        expPool: prev.expPool + p.exp,
        researchData: prev.researchData + p.researchData,
        baseEnergy: prev.baseEnergy + p.energy,
        materials: {
          ...prev.materials,
          gearAlloy: prev.materials.gearAlloy + p.gearAlloy,
        },
        base: {
          ...prev.base,
          lastCollectAt: Date.now(),
        },
        missions: incrementMissionProgress(prev, { base_actions: 1 }),
      };
    });
    showNotice(
      `เก็บผลผลิตฐานสำเร็จ: +${prod.gold}G · +${prod.exp} EXP · +${prod.researchData} Research · +${prod.energy} Energy · +${prod.gearAlloy} Alloy`
    );
  };

  const handleUpgradeBuilding = (bId: BaseBuildingId, goldCost: number, alloyCost: number) => {
    if (save.gold < goldCost || save.materials.gearAlloy < alloyCost) return;
    const curLvl = save.base.buildings[bId] || 1;
    if (bId !== 'commandCenter' && curLvl >= ccLevel + 1) return;
    soundFx.buff();
    onUpdateSave((prev) => ({
      ...prev,
      gold: prev.gold - goldCost,
      materials: { ...prev.materials, gearAlloy: prev.materials.gearAlloy - alloyCost },
      base: {
        ...prev.base,
        buildings: {
          ...prev.base.buildings,
          [bId]: (prev.base.buildings[bId] || 1) + 1,
        },
      },
      missions: incrementMissionProgress(prev, { base_actions: 1 }),
    }));
    showNotice(`อัปเกรดอาคารเป็น Lv.${curLvl + 1} สำเร็จ!`);
  };

  const handleUpgradeResearch = (techId: ResearchTechId, costData: number) => {
    if (save.researchData < costData) return;
    soundFx.buff();
    onUpdateSave((prev) => ({
      ...prev,
      researchData: prev.researchData - costData,
      base: {
        ...prev.base,
        research: {
          ...prev.base.research,
          [techId]: (prev.base.research[techId] || 0) + 1,
        },
      },
      missions: incrementMissionProgress(prev, { base_actions: 1 }),
    }));
    showNotice('วิจัยบัฟถาวรสำเร็จ! ค่าพลัง Rider ทั้งทีมเพิ่มขึ้น');
  };

  const handleCraftEquipment = (recipeId: string) => {
    const rec = WORKSHOP_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return;
    if (
      save.base.buildings.workshop < rec.requiredWorkshopLevel ||
      save.gold < rec.goldCost ||
      save.materials.gearAlloy < rec.alloyCost ||
      save.baseEnergy < rec.energyCost
    ) {
      return;
    }
    soundFx.ultimate();
    const crafted = createEquipmentByRarity(rec.rarity);
    onUpdateSave((prev) => ({
      ...prev,
      gold: prev.gold - rec.goldCost,
      baseEnergy: prev.baseEnergy - rec.energyCost,
      materials: { ...prev.materials, gearAlloy: prev.materials.gearAlloy - rec.alloyCost },
      inventory: [crafted, ...prev.inventory],
    }));
    showNotice(`Workshop สร้างสำเร็จ: ${crafted.name} (${crafted.rarity})!`);
  };

  const handleStartDispatch = () => {
    const mission = DISPATCH_MISSIONS.find((m) => m.id === selectedDispatchId);
    if (!mission || selectedRiders.length === 0) return;
    if (save.baseEnergy < mission.energyCost || save.base.buildings.dispatchCenter < mission.requiredCenterLevel) return;
    soundFx.buff();
    onUpdateSave((prev) => ({
      ...prev,
      baseEnergy: prev.baseEnergy - mission.energyCost,
      base: {
        ...prev.base,
        dispatches: [
          ...prev.base.dispatches,
          {
            uid: `disp-${Date.now()}`,
            missionId: mission.id,
            riderIds: selectedRiders,
            startedAt: Date.now(),
            durationSec: mission.durationSec,
          },
        ],
      },
    }));
    setSelectedRiders([]);
    showNotice(`ส่ง Rider ${selectedRiders.length} คนออกทำภารกิจ ${mission.name} แล้ว!`);
  };

  const handleClaimDispatch = (uid: string) => {
    const item = save.base.dispatches.find((d) => d.uid === uid);
    if (!item) return;
    const mission = DISPATCH_MISSIONS.find((m) => m.id === item.missionId);
    if (!mission) return;
    const bonusMult = 1 + (item.riderIds.length - 1) * 0.25;
    const rw = mission.rewards;

    const dropChance =
      mission.id === 'disp-elite' ? 1 : mission.id === 'disp-research' ? 0.75 : 0.5;
    const dropRarity: Rarity =
      mission.id === 'disp-elite'
        ? Math.random() < 0.35
          ? 'SSR'
          : 'SR'
        : mission.id === 'disp-research'
          ? 'SR'
          : 'R';
    const relicDrop = Math.random() < dropChance ? createEquipmentByRarity(dropRarity) : null;

    soundFx.buff();
    onUpdateSave((prev) => ({
      ...prev,
      gold: prev.gold + Math.round(rw.gold * bonusMult),
      expPool: prev.expPool + Math.round(rw.exp * bonusMult),
      gems: prev.gems + rw.gems,
      researchData: prev.researchData + Math.round(rw.researchData * bonusMult),
      materials: {
        ...prev.materials,
        coreCrystal: prev.materials.coreCrystal + rw.coreCrystal,
        gearAlloy: prev.materials.gearAlloy + rw.gearAlloy,
      },
      inventory: relicDrop ? [relicDrop, ...prev.inventory] : prev.inventory,
      base: {
        ...prev.base,
        dispatches: prev.base.dispatches.filter((d) => d.uid !== uid),
      },
      missions: incrementMissionProgress(prev, { base_actions: 1 }),
    }));
    const statText = relicDrop?.mainStat
      ? ` [${RELIC_STAT_LABELS[relicDrop.mainStat.key].label} ${formatRelicStatValue(relicDrop.mainStat)}]`
      : '';
    showNotice(
      `รับรางวัล Dispatch: +${Math.round(rw.gold * bonusMult)}G · +${rw.gems} Gems · +${Math.round(rw.researchData * bonusMult)} Research${
        relicDrop ? ` · ได้รับ Relic: ${relicDrop.name} (${relicDrop.rarity})${statText}` : ''
      }`
    );
  };

  const buildingIcon = (id: BaseBuildingId) => {
    if (id === 'commandCenter') return Cpu;
    if (id === 'trainingRoom') return ArrowUpCircle;
    if (id === 'researchLab') return FlaskConical;
    if (id === 'workshop') return Hammer;
    if (id === 'energyReactor') return BatteryCharging;
    return Send;
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3 px-0.5 pb-2 border-b border-white/10">
        <div>
          <div className="text-[11px] font-mono text-emerald-300/90">
            03 · จัดการฐานและวิจัยเทคโนโลยี
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Home className="w-5 h-5 text-emerald-400" />
            <span>Rider Base</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono">
          <ItemAmount id="researchData" amount={save.researchData} showLabel size={18} />
          <ItemAmount id="baseEnergy" amount={save.baseEnergy} showLabel size={18} />
          <ItemAmount id="gearAlloy" amount={save.materials.gearAlloy} showLabel size={18} />
          <button
            onClick={handleCollectAll}
            className="min-h-[36px] px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PackageCheck className="w-4 h-4" />
            <span>เก็บผลผลิตออฟไลน์</span>
          </button>
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-950/85 border border-emerald-500/50 px-3.5 py-2 text-xs font-mono text-emerald-200">
          {notice}
        </div>
      )}

      {/* Offline Accumulation Preview */}
      <div className="bg-[#0B0E1A] border border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-slate-400">ผลผลิตสะสมรอเก็บ (สูงสุด {prod.maxHours} ชม.)</span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ItemAmount id="gold" amount={prod.gold} prefix="+" size={15} />
          <ItemAmount id="exp" amount={prod.exp} prefix="+" size={15} />
          <ItemAmount id="researchData" amount={prod.researchData} prefix="+" size={15} />
          <ItemAmount id="baseEnergy" amount={prod.energy} prefix="+" size={15} />
          <ItemAmount id="gearAlloy" amount={prod.gearAlloy} prefix="+" size={15} />
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[#0B0E1A] p-1.5 border border-[#28314D]">
        {(['FACILITIES', 'RESEARCH', 'WORKSHOP', 'DISPATCH'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              soundFx.tap();
              setSubTab(t);
            }}
            className={`min-h-[38px] px-4 text-xs font-mono font-bold cursor-pointer ${
              subTab === t ? 'bg-emerald-500 text-[#090B14]' : 'text-slate-300 hover:bg-[#161E35]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {subTab === 'FACILITIES' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BASE_BUILDINGS.map((b) => {
            const Icon = buildingIcon(b.id);
            const lvl = save.base.buildings[b.id] || 1;
            const goldCost = b.baseUpgradeGold * lvl;
            const alloyCost = b.baseUpgradeAlloy * lvl;
            const capped = b.id !== 'commandCenter' && lvl >= ccLevel + 1;
            const canAfford = save.gold >= goldCost && save.materials.gearAlloy >= alloyCost && !capped;

            return (
              <div key={b.id} className="bg-[#0B0E1A] border border-emerald-500/35 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <Icon className="w-4 h-4 text-emerald-300" />
                      <span>{b.name}</span>
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-950 border border-emerald-500/50 text-[11px] font-mono text-emerald-300 font-bold">
                      LV {lvl}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-amber-300">{b.role}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{b.description}</p>
                </div>

                <button
                  disabled={!canAfford}
                  onClick={() => handleUpgradeBuilding(b.id, goldCost, alloyCost)}
                  className="min-h-[38px] px-3 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-1.5 flex-wrap"
                >
                  {capped ? (
                    `ต้องอัป Command Center เป็น Lv.${ccLevel + 1} ก่อน`
                  ) : (
                    <>
                      <span>อัปเกรด</span>
                      <ItemIcon id="gold" size={14} />
                      <span className="font-mono tabular-nums">{goldCost.toLocaleString()}</span>
                      <ItemIcon id="gearAlloy" size={14} />
                      <span className="font-mono tabular-nums">{alloyCost}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {subTab === 'RESEARCH' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {RESEARCH_TECHS.map((tech) => {
            const lvl = save.base.research[tech.id] || 0;
            const maxed = lvl >= tech.maxLevel;
            const cost = tech.baseCostData * (lvl + 1);
            return (
              <div key={tech.id} className="bg-[#0B0E1A] border border-sky-500/40 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{tech.name}</span>
                    <span className="text-xs font-mono text-sky-300 font-bold">
                      LV {lvl}/{tech.maxLevel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{tech.description}</p>
                  <div className="text-xs font-mono text-emerald-300 mt-2">
                    โบนัสปัจจุบัน: +{lvl * tech.perLevelPct}% (ถัดไป +{(lvl + 1) * tech.perLevelPct}%)
                  </div>
                </div>
                <button
                  disabled={maxed || save.researchData < cost}
                  onClick={() => handleUpgradeResearch(tech.id, cost)}
                  className="min-h-[38px] px-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  {maxed ? (
                    'MAX LEVEL'
                  ) : (
                    <>
                      <span>วิจัย</span>
                      <ItemIcon id="researchData" size={15} />
                      <span className="font-mono tabular-nums">{cost}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {subTab === 'WORKSHOP' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {WORKSHOP_RECIPES.map((rec) => {
            const unlocked = save.base.buildings.workshop >= rec.requiredWorkshopLevel;
            const canCraft =
              unlocked &&
              save.gold >= rec.goldCost &&
              save.materials.gearAlloy >= rec.alloyCost &&
              save.baseEnergy >= rec.energyCost;
            return (
              <div key={rec.id} className="bg-[#0B0E1A] border border-amber-500/45 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono text-amber-300">WORKSHOP LV.{rec.requiredWorkshopLevel}+</div>
                  <div className="text-sm font-bold text-white inline-flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-amber-300" />
                    <span>{rec.name}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-300 pt-1">
                    <ItemAmount id="gold" amount={rec.goldCost} size={16} />
                    <ItemAmount id="gearAlloy" amount={rec.alloyCost} size={16} />
                    <ItemAmount id="baseEnergy" amount={rec.energyCost} size={16} />
                  </div>
                </div>
                <button
                  disabled={!canCraft}
                  onClick={() => handleCraftEquipment(rec.id)}
                  className="min-h-[40px] px-3 bg-amber-500 hover:bg-amber-400 text-[#090B14] text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer"
                >
                  {unlocked ? `สร้างอุปกรณ์ ${rec.rarity}` : `ต้องมี Workshop Lv.${rec.requiredWorkshopLevel}`}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {subTab === 'DISPATCH' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Launch New Dispatch */}
          <div className="lg:col-span-7 bg-[#0B0E1A] border border-[#28314D] p-4 space-y-3">
            <h3 className="text-sm font-bold text-emerald-300">ส่ง Rider ทำภารกิจอัตโนมัติ (สูงสุด 3 คน/ภารกิจ)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DISPATCH_MISSIONS.map((m) => {
                const sel = m.id === selectedDispatchId;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      soundFx.tap();
                      setSelectedDispatchId(m.id);
                    }}
                    className={`p-2.5 border text-left text-xs cursor-pointer ${
                      sel ? 'bg-[#17253B] border-emerald-400' : 'bg-[#111629] border-white/10'
                    }`}
                  >
                    <div className="font-bold text-white">{m.name}</div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-emerald-300 mt-1">
                      <span>{m.durationSec}s</span>
                      <span className="text-slate-500">·</span>
                      <ItemAmount id="baseEnergy" amount={m.energyCost} size={14} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-amber-300 mt-1">
                      <ItemAmount id="gold" amount={m.rewards.gold} prefix="+" size={13} />
                      <ItemAmount id="gem" amount={m.rewards.gems} prefix="+" size={13} />
                      <ItemAmount id="researchData" amount={m.rewards.researchData} prefix="+" size={13} />
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <div className="text-xs font-mono text-slate-400 mb-1.5">
                เลือก Rider ที่ว่าง ({selectedRiders.length}/3):
              </div>
              {unlockedRiders.length === 0 ? (
                <div className="text-xs text-slate-400 py-3">ยังไม่มี Rider ที่ปลดล็อก</div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                  {unlockedRiders.map((c) => {
                    const busy = busyRiderIds.has(c.id);
                    const picked = selectedRiders.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        disabled={busy}
                        onClick={() => {
                          soundFx.tap();
                          setSelectedRiders((prev) =>
                            prev.includes(c.id)
                              ? prev.filter((id) => id !== c.id)
                              : prev.length < 3
                                ? [...prev, c.id]
                                : prev
                          );
                        }}
                        className={`px-2.5 py-1.5 border text-xs font-semibold cursor-pointer ${
                          busy
                            ? 'bg-slate-900 border-white/5 text-slate-500 cursor-not-allowed'
                            : picked
                              ? 'bg-emerald-600 border-emerald-300 text-white'
                              : 'bg-[#13182E] border-white/15 text-slate-200'
                        }`}
                      >
                        {c.name} {busy ? '(ภารกิจ)' : ''}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              disabled={selectedRiders.length === 0}
              onClick={handleStartDispatch}
              className="min-h-[40px] px-5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer"
            >
              ส่งทีม Dispatch
            </button>
          </div>

          {/* Right: Active Dispatches */}
          <div className="lg:col-span-5 bg-[#0B0E1A] border border-[#28314D] p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-amber-300">ภารกิจที่กำลังดำเนินการ ({save.base.dispatches.length})</h3>
            {save.base.dispatches.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">ยังไม่มีทีมออกไปปฏิบัติภารกิจ</div>
            ) : (
              save.base.dispatches.map((d) => {
                const m = DISPATCH_MISSIONS.find((x) => x.id === d.missionId);
                const elapsed = Math.floor((nowMs - d.startedAt) / 1000);
                const left = Math.max(0, d.durationSec - elapsed);
                const done = left === 0;
                return (
                  <div key={d.uid} className="bg-[#111629] border border-white/10 p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white">{m?.name || 'Dispatch'}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {d.riderIds.length} Riders · {done ? 'สำเร็จแล้ว!' : `เหลือ ${left} วินาที`}
                      </div>
                    </div>
                    <button
                      disabled={!done}
                      onClick={() => handleClaimDispatch(d.uid)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#090B14] text-xs font-bold pixel-btn disabled:opacity-40 cursor-pointer"
                    >
                      {done ? 'รับรางวัล' : `${left}s`}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

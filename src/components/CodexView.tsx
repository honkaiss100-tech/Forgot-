import React, { useMemo, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Crown,
  Flame,
  Gem,
  HelpCircle,
  Lock,
  Play,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { getCharLockReasonTh, isCharLocked, isRelicSetLocked } from '../data/contentLocks';
import { CODEX_ENEMIES, CodexEnemyEntry, toCodexEnemyDef } from '../data/codexData';
import { resolveEnemyKit } from '../data/enemySkillSystem';
import {
  getRelicMainStatPool,
  getSignatureRiderLabel,
  normalizeRelicItem,
  RELIC_SETS,
  RELIC_SLOT_META,
  RELIC_STAT_LABELS,
} from '../data/relics';
import { RIDER_RELIC_VISUALS } from '../data/relicPixelArt';
import { getDisplayRiderName, getEffectiveSkills, getRiderFormDef } from '../data/riderForms';
import {
  AnimState,
  CharacterDefinition,
  ElementType,
  EquipSlot,
  PlayerSaveState,
  Rarity,
  RelicSetDefinition,
  RiderFormMode,
  RiderRole,
} from '../types/game';
import { getCommanderLevel, RARITY_COLORS } from '../utils/gameLogic';
import { ELEMENTS, ELEMENT_META, getCountersForElement } from '../utils/elementSystem';
import { soundFx } from '../utils/soundFx';
import { PixelSprite } from './PixelSprite';
import { RelicIcon } from './RelicIcon';
import { hasCinematicUltimate, UltimateCutscene } from './UltimateCutscene';
import { EvoltoUltimateCutscene } from './EvoltoUltimateCutscene';
import { BuffCodexPanel } from './BuffCodexPanel';
import { AttackVfxCodexPanel } from './AttackVfxCodexPanel';
import { ElementsCodexPanel } from './ElementsCodexPanel';
import { GameGuideCodexPanel, ItemsCodexPanel } from './ItemsAndGuideCodexPanel';
import { ElementBadge, ElementIcon } from './ElementBadge';
import { BuffIcon } from './BuffIcon';
import { RIDER_ROLES, ROLE_META, RoleBadge, RoleIcon } from './RoleBadge';
import { RarityCharacterFrame, RARITY_FRAME_META } from './RarityCharacterFrame';
import { BUFF_CATEGORY_MAP, BUFF_MAP, resolveRiderBuffProfile } from '../data/buffSystem';
import { getActiveSkillApCost, getBasicSkillApGain } from '../utils/combatBuffEngine';

interface CodexViewProps {
  save: PlayerSaveState;
}

type CodexSection =
  | 'RIDERS'
  | 'BOSSES'
  | 'MONSTERS'
  | 'RELICS'
  | 'ELEMENTS'
  | 'ITEMS'
  | 'GUIDE'
  | 'BUFFS'
  | 'ATTACK_VFX';

export const CodexView: React.FC<CodexViewProps> = ({ save }) => {
  const [section, setSection] = useState<CodexSection>('RIDERS');
  const [search, setSearch] = useState('');
  const [riderRarityFilter, setRiderRarityFilter] = useState<'ALL' | 'EVENT' | Rarity>('ALL');
  const [riderRoleFilter, setRiderRoleFilter] = useState<'ALL' | RiderRole>('ALL');
  const [riderElementFilter, setRiderElementFilter] = useState<'ALL' | ElementType>('ALL');
  const [bossTierFilter, setBossTierFilter] = useState<'ALL' | 'FINAL_BOSS' | 'MINI_BOSS'>('ALL');
  const commanderLevel = getCommanderLevel(save);

  const [selectedRiderId, setSelectedRiderId] = useState<string>(CHARACTERS[0]?.id || 'PR-001');
  const [selectedBossId, setSelectedBossId] = useState<string>(CODEX_ENEMIES[0].id);
  const [selectedMonsterId, setSelectedMonsterId] = useState<string>(
    CODEX_ENEMIES.find((e) => e.category === 'MONSTER')?.id || CODEX_ENEMIES[0].id
  );
  const [selectedRelicSetId, setSelectedRelicSetId] = useState<string>(RELIC_SETS[0].id);

  const [previewForm, setPreviewForm] = useState<RiderFormMode>('BASE');
  const [previewAnim, setPreviewAnim] = useState<AnimState>('IDLE');
  const [previewUltimate, setPreviewUltimate] = useState(false);
  const [previewEvoltoUlt, setPreviewEvoltoUlt] = useState(false);

  const unlockedRiderCount = CHARACTERS.filter((c) => save.heroes[c.id]?.unlocked).length;
  const bossList = useMemo(() => CODEX_ENEMIES.filter((e) => e.category === 'BOSS'), []);
  const monsterList = useMemo(() => CODEX_ENEMIES.filter((e) => e.category === 'MONSTER'), []);

  // Count how many pieces per set are owned in inventory
  const ownedCountBySet = useMemo(() => {
    const map: Record<string, number> = {};
    save.inventory.forEach((raw) => {
      const norm = normalizeRelicItem(raw);
      if (norm.setId) {
        map[norm.setId] = (map[norm.setId] || 0) + 1;
      }
    });
    return map;
  }, [save.inventory]);

  const ownedSetTotal = RELIC_SETS.filter((s) => (ownedCountBySet[s.id] || 0) > 0).length;

  const q = search.trim().toLowerCase();

  const filteredRiders = useMemo(
    () =>
      CHARACTERS.filter((c) => {
        if (riderRarityFilter === 'EVENT') {
          if (!c.isLimited) return false;
        } else if (riderRarityFilter !== 'ALL' && c.rarity !== riderRarityFilter) {
          return false;
        }
        if (riderRoleFilter !== 'ALL' && c.role !== riderRoleFilter) return false;
        if (riderElementFilter !== 'ALL' && c.element !== riderElementFilter) return false;
        if (!q) return true;
        const form = getRiderFormDef(c.id);
        const elMeta = ELEMENT_META[c.element];
        return (
          c.name.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.element.toLowerCase().includes(q) ||
          elMeta.labelTh.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q) ||
          (form?.formName.toLowerCase().includes(q) ?? false)
        );
      }),
    [riderRarityFilter, riderRoleFilter, riderElementFilter, q]
  );

  const filteredBosses = useMemo(
    () =>
      bossList.filter((b) => {
        if (bossTierFilter !== 'ALL' && b.tier !== bossTierFilter) return false;
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          b.thTitle.toLowerCase().includes(q) ||
          b.era.toLowerCase().includes(q) ||
          b.skillName.toLowerCase().includes(q)
        );
      }),
    [bossList, bossTierFilter, q]
  );

  const filteredMonsters = useMemo(
    () =>
      monsterList.filter((m) => {
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.thTitle.toLowerCase().includes(q) ||
          m.era.toLowerCase().includes(q) ||
          m.skillName.toLowerCase().includes(q)
        );
      }),
    [monsterList, q]
  );

  const filteredRelics = useMemo(
    () =>
      RELIC_SETS.filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.riderSeries.toLowerCase().includes(q) ||
          (r.weaponSummary?.toLowerCase().includes(q) ?? false) ||
          r.twoPieceDesc.toLowerCase().includes(q) ||
          r.fourPieceDesc.toLowerCase().includes(q)
        );
      }),
    [q]
  );

  const activeRider: CharacterDefinition =
    filteredRiders.find((c) => c.id === selectedRiderId) || filteredRiders[0] || CHARACTERS[0];
  const activeBoss: CodexEnemyEntry =
    filteredBosses.find((b) => b.id === selectedBossId) || filteredBosses[0] || bossList[0];
  const activeMonster: CodexEnemyEntry =
    filteredMonsters.find((m) => m.id === selectedMonsterId) || filteredMonsters[0] || monsterList[0];
  const activeRelicSet: RelicSetDefinition =
    filteredRelics.find((r) => r.id === selectedRelicSetId) || filteredRelics[0] || RELIC_SETS[0];

  const activeRiderProg = save.heroes[activeRider.id];
  const activeRiderForm = getRiderFormDef(activeRider.id);
  const effectivePreviewForm: RiderFormMode = activeRiderForm ? previewForm : 'BASE';
  const effectiveRiderSkills = getEffectiveSkills(activeRider, effectivePreviewForm);

  return (
    <div className="codex-root space-y-4 min-w-0 w-full pixelated">
      {/* Header Banner */}
      <section className="codex-header bg-[#0B0E1A]/95 pixel-frame border-cyan-500/70 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3 min-w-0">
        <div>
          <div className="text-[10px] font-mono tracking-widest text-cyan-300 uppercase">
            PIXEL RIDER ARCHIVE · CHRONICLE ENCYCLOPEDIA
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#F1EDE4] inline-flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <BookOpen className="w-5 h-5 text-cyan-300" />
            <span>CODEX · ศูนย์รวมข้อมูลเกมทั้งหมด</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
          <span>
            Riders: <strong className="text-amber-300">{unlockedRiderCount}/{CHARACTERS.length}</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span>
            Bosses: <strong className="text-rose-300">{bossList.length}</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span>
            Monsters: <strong className="text-emerald-300">{monsterList.length}</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span>
            Relics: <strong className="text-cyan-300">{ownedSetTotal}/{RELIC_SETS.length}</strong>
          </span>
        </div>
      </section>

      {/* Section Tabs + Search */}
      <section className="codex-toolbar bg-[#0B0E1A] pixel-frame p-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="codex-tabs-strip flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {(
            [
              { id: 'RIDERS' as const, label: `RIDERS (${CHARACTERS.length})`, icon: Shield },
              { id: 'ELEMENTS' as const, label: 'ธาตุ & ดาเมจ (8)', icon: Flame },
              { id: 'ITEMS' as const, label: 'ไอเทม & เหรียญ (19)', icon: Backpack },
              { id: 'RELICS' as const, label: `RELICS (${RELIC_SETS.length})`, icon: Gem },
              { id: 'BOSSES' as const, label: `BOSSES (${bossList.length})`, icon: Crown },
              { id: 'MONSTERS' as const, label: `MONSTERS (${monsterList.length})`, icon: Skull },
              { id: 'BUFFS' as const, label: 'BUFFS (6x5)', icon: Sparkles },
              { id: 'ATTACK_VFX' as const, label: 'ATTACK VFX (11)', icon: Swords },
              { id: 'GUIDE' as const, label: 'คู่มือโหมด (8)', icon: HelpCircle },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = section === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  soundFx.tap();
                  setSection(t.id);
                  setSearch('');
                }}
                className={`codex-tab-btn min-h-[38px] px-3.5 py-1.5 text-xs font-mono font-bold pixel-btn inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#D9B675] text-[#090B14]'
                    : 'bg-[#171E36] text-slate-200 hover:text-white hover:bg-[#212B4D]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="codex-search-wrap relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ, ธาตุ, ยุค, สกิล..."
            className="codex-search-input w-full min-h-[36px] pl-8 pr-3 bg-[#111629] border border-[#2C3654] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
      </section>

      {/* ==================== TAB 1: RIDERS ==================== */}
      {section === 'RIDERS' && (
        <div className="codex-split-grid grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 min-w-0">
          {/* Left Rider Roster */}
          <div className="codex-left-col lg:col-span-5 bg-[#0B0E1A] pixel-frame p-2 sm:p-3 space-y-1.5 sm:space-y-2.5 min-w-0 overflow-hidden">
            <div className="codex-filter-row flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {(['ALL', 'EVENT', 'SECRET', 'UR', 'SSR', 'SR', 'R'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    soundFx.tap();
                    setRiderRarityFilter(r);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-mono font-bold pixel-btn cursor-pointer whitespace-nowrap ${
                    riderRarityFilter === r
                      ? r === 'EVENT'
                        ? 'bg-pink-500 text-white border-pink-300'
                        : r === 'SECRET'
                          ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-fuchsia-400 text-[#090B14] border-white'
                          : 'bg-cyan-500 text-[#090B14] border-cyan-300'
                      : r === 'EVENT'
                        ? 'bg-[#22122A] text-pink-300 border-pink-500/40 hover:border-pink-400'
                        : r === 'SECRET'
                          ? 'bg-[#231707] text-amber-300 border-amber-500/45 hover:border-amber-300'
                          : 'bg-[#12172B] text-slate-300 border-white/10 hover:border-white/30'
                  }`}
                >
                  {r === 'EVENT'
                    ? `EVENT & REIWA (${CHARACTERS.filter((c) => c.isLimited).length})`
                    : r}
                </button>
              ))}
            </div>
            <div className="codex-filter-row flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              <button
                onClick={() => {
                  soundFx.tap();
                  setRiderRoleFilter('ALL');
                }}
                className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer whitespace-nowrap ${
                  riderRoleFilter === 'ALL'
                    ? 'bg-[#D9B675] text-[#090B14] border-[#FDE68A]'
                    : 'bg-[#12172B] text-slate-300 border-white/10 hover:border-white/30'
                }`}
              >
                ALL ROLES
              </button>
              {RIDER_ROLES.map((role) => {
                const meta = ROLE_META[role];
                const active = riderRoleFilter === role;
                const count = CHARACTERS.filter((c) => c.role === role).length;
                return (
                  <button
                    key={role}
                    onClick={() => {
                      soundFx.tap();
                      setRiderRoleFilter((prev) => (prev === role ? 'ALL' : role));
                    }}
                    title={meta.descTh}
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                      active
                        ? meta.activeBtnClass
                        : 'bg-[#12172B] text-slate-300 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <RoleIcon role={role} size={13} glow={active} />
                    <span>{meta.label} ({count})</span>
                  </button>
                );
              })}
            </div>
            <div className="codex-filter-row flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              <button
                onClick={() => {
                  soundFx.tap();
                  setRiderElementFilter('ALL');
                }}
                className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer whitespace-nowrap ${
                  riderElementFilter === 'ALL'
                    ? 'bg-cyan-500 text-[#090B14] border-cyan-200'
                    : 'bg-[#12172B] text-slate-300 border-white/10 hover:border-white/30'
                }`}
              >
                ALL EL
              </button>
              {ELEMENTS.map((el) => {
                const em = ELEMENT_META[el];
                const active = riderElementFilter === el;
                const count = CHARACTERS.filter((c) => c.element === el).length;
                return (
                  <button
                    key={el}
                    onClick={() => {
                      soundFx.tap();
                      setRiderElementFilter((prev) => (prev === el ? 'ALL' : el));
                    }}
                    title={`${em.labelEn} (${em.labelTh}) — ${em.descTh}`}
                    className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                      active
                        ? `${em.bgClass} ${em.borderClass} ${em.textClass}`
                        : 'bg-[#12172B] text-slate-300 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <ElementIcon element={el} size={14} glow={active} />
                    <span>{em.shortTh} ({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="codex-roster-list max-h-[540px] overflow-y-auto space-y-1.5 pr-1">
              {filteredRiders.map((c) => {
                const owned = Boolean(save.heroes[c.id]?.unlocked);
                const selected = activeRider.id === c.id;
                const rc = RARITY_COLORS[c.rarity];
                const charLocked = isCharLocked(c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      soundFx.tap();
                      setSelectedRiderId(c.id);
                    }}
                    className={`codex-roster-card w-full p-2 sm:p-2.5 border text-left flex items-center gap-2.5 sm:gap-3 cursor-pointer transition-colors min-w-0 ${
                      selected
                        ? 'bg-[#17203A] border-[#D9B675]'
                        : 'bg-[#101424] border-white/10 hover:border-white/25'
                    } ${charLocked ? 'opacity-65' : ''}`}
                  >
                    <RarityCharacterFrame
                      rarity={c.rarity}
                      size="xs"
                      dimmed={!owned || charLocked}
                      className="codex-roster-frame"
                    >
                      <PixelSprite character={c} mode="BATTLE" anim="IDLE" size={40} />
                    </RarityCharacterFrame>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          <span className="truncate">
                            #{String(c.codexIndex).padStart(2, '0')} · {c.name}
                          </span>
                          {c.id.startsWith('PR-R') && (
                            <span className="px-1 py-0.2 bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 text-[8px] font-mono shrink-0">
                              REIWA
                            </span>
                          )}
                          {c.id.startsWith('PR-M') && (
                            <span className="px-1 py-0.2 bg-pink-500/20 border border-pink-400/60 text-pink-200 text-[8px] font-mono shrink-0">
                              MY-TH
                            </span>
                          )}
                        </span>
                        <span className={`text-[10px] font-mono font-bold shrink-0 ${rc.text}`}>
                          {c.rarity}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                        <RoleIcon role={c.role} size={14} glow={false} />
                        <ElementIcon element={c.element} size={14} />
                        <span className="truncate">
                          {c.role} · {ELEMENT_META[c.element].shortTh}
                          {c.isLimited ? ' · Event Limited' : ''}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono mt-0.5">
                        {charLocked ? (
                          <span className="text-rose-300 inline-flex items-center gap-1 font-bold">
                            <Lock className="w-2.5 h-2.5" /> ปิดชั่วคราว
                          </span>
                        ) : owned ? (
                          <span className="text-emerald-300">
                            OWNED · LV {save.heroes[c.id].level}
                          </span>
                        ) : (
                          <span className="text-slate-500 inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> NOT UNLOCKED
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
              {filteredRiders.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-400">
                  ไม่พบ Rider ที่ตรงกับคำค้นหา
                </div>
              )}
            </div>
          </div>

          {/* Right Rider Inspector */}
          <div className="codex-right-col lg:col-span-7 bg-[#0B0E1A] pixel-frame-gold p-2.5 sm:p-4 space-y-2.5 sm:space-y-4 min-w-0">
            <div className="codex-inspector-hero shrink-0 flex flex-col sm:flex-row items-center sm:items-start gap-2.5 sm:gap-5 bg-[#12172B] pixel-frame p-2.5 sm:p-4 min-w-0 overflow-visible">
              <div className="flex flex-col items-center gap-2.5 shrink-0">
                <RarityCharacterFrame
                  rarity={activeRider.rarity}
                  size="lg"
                  badgeText={`#${String(activeRider.codexIndex).padStart(2, '0')}`}
                  cornerTag={activeRiderProg?.unlocked ? `LV ${activeRiderProg.level}` : undefined}
                  subLabel={activeRider.name}
                  className="codex-inspector-frame codex-inspector-sprite"
                >
                  <PixelSprite
                    character={activeRider}
                    mode="BATTLE"
                    anim={previewAnim}
                    formMode={effectivePreviewForm}
                    size={104}
                  />
                </RarityCharacterFrame>

                {/* Preview Form & Anim Controls */}
                {activeRiderForm && (
                  <div className="flex items-center gap-1 pt-0.5">
                    {(['BASE', 'FINAL'] as RiderFormMode[]).map((fm) => (
                      <button
                        key={fm}
                        onClick={() => {
                          soundFx.tap();
                          setPreviewForm(fm);
                        }}
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer whitespace-nowrap ${
                          previewForm === fm
                            ? 'bg-amber-400 text-[#090B14] border-amber-200'
                            : 'bg-[#090C16] text-slate-300 border-white/15'
                        }`}
                      >
                        {fm === 'BASE' ? 'BASE' : 'FINAL FORM'}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap justify-center gap-1 max-w-[172px]">
                  {(['IDLE', 'RUN', 'ATTACK', 'SLASH', 'DASH', 'SKILL', 'FINISHER'] as AnimState[]).map((a) => (
                    <button
                      key={a}
                      onClick={() => {
                        soundFx.tap();
                        setPreviewAnim(a);
                      }}
                      className={`px-1.5 py-0.5 text-[9px] font-mono border cursor-pointer whitespace-nowrap ${
                        previewAnim === a
                          ? 'bg-cyan-500 text-[#090B14] border-cyan-200 font-bold'
                          : 'bg-[#090C16] text-slate-400 border-white/10'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 min-w-0 w-full space-y-2 text-center sm:text-left break-words">
                <div className="text-[11px] font-mono text-amber-300 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  <RoleBadge role={activeRider.role} size="sm" />
                  <ElementBadge element={activeRider.element} size="sm" showThai />
                  <span className="break-words">
                    <strong className={RARITY_FRAME_META[activeRider.rarity].nameClass}>
                      {RARITY_FRAME_META[activeRider.rarity].label}
                    </strong>
                    {activeRider.isLimited ? ' · Event Limited' : ''}
                    {activeRiderProg?.unlocked ? ` · OWNED (LV ${activeRiderProg.level})` : ' · LOCKED'}
                  </span>
                  {activeRider.id.startsWith('PR-R') && (
                    <span className="px-1.5 py-0.5 bg-cyan-500/25 border border-cyan-300/60 text-cyan-200 text-[9px] font-bold">
                      REIWA ERA
                    </span>
                  )}
                  {activeRider.id.startsWith('PR-M') && (
                    <span className="px-1.5 py-0.5 bg-pink-500/25 border border-pink-300/60 text-pink-200 text-[9px] font-bold">
                      MY-TH EVENT
                    </span>
                  )}
                  {isCharLocked(activeRider.id) && (
                    <span className="px-1.5 py-0.5 bg-rose-950/90 border border-rose-400/80 text-rose-200 text-[9px] font-bold inline-flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" /> ปิดชั่วคราว
                    </span>
                  )}
                </div>
                {isCharLocked(activeRider.id) && (
                  <div className="bg-rose-950/40 border border-rose-400/60 px-2.5 py-1.5 text-[11px] text-rose-100">
                    {getCharLockReasonTh(activeRider.id) || 'ตัวละครนี้ถูกล็อกไว้ชั่วคราว'}
                  </div>
                )}
                <h3
                  className="text-lg sm:text-xl font-bold text-white leading-tight break-words"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {getDisplayRiderName(activeRider, effectivePreviewForm)}
                </h3>
                <div className="text-xs text-cyan-200 font-medium break-words">
                  {effectivePreviewForm === 'FINAL' && activeRiderForm
                    ? activeRiderForm.formTitle
                    : activeRider.title}
                </div>
                <p className="codex-hide-compact text-xs text-slate-300 leading-relaxed break-words">
                  {effectivePreviewForm === 'FINAL' && activeRiderForm ? activeRiderForm.lore : activeRider.lore}
                </p>
                <div className="codex-hide-compact text-[11px] font-mono text-slate-400 break-words">{activeRider.visualNotes}</div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-[10px] font-mono">
                  <span className="inline-flex items-center gap-1 text-emerald-300 bg-emerald-950/50 border border-emerald-500/35 px-2 py-0.5">
                    ชนะทาง:
                    {ELEMENT_META[activeRider.element].strongAgainst.length > 0
                      ? ELEMENT_META[activeRider.element].strongAgainst.map((s) => (
                          <span key={s} className="inline-flex items-center gap-0.5 text-emerald-100">
                            <ElementIcon element={s} size={13} />
                            {ELEMENT_META[s].shortTh}
                          </span>
                        ))
                      : ' —'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-300 bg-rose-950/50 border border-rose-500/35 px-2 py-0.5">
                    แพ้ทาง:
                    {getCountersForElement(activeRider.element).length > 0
                      ? getCountersForElement(activeRider.element).map((c) => (
                          <span key={c.element} className="inline-flex items-center gap-0.5 text-rose-100">
                            <ElementIcon element={c.element} size={13} />
                            {ELEMENT_META[c.element].shortTh} ×{c.multiplier.toFixed(1)}
                          </span>
                        ))
                      : ' ไม่แพ้ทาง'}
                  </span>
                  {activeRider.element === 'Psychic' && (
                    <span className="text-fuchsia-200 bg-fuchsia-950/60 border border-fuchsia-400/50 px-2 py-0.5">
                      ข้าม DEF 20%
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Base Stats Lv.1 */}
            <div className="shrink-0 grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
              {[
                { label: 'BASE HP', val: activeRider.baseStats.hp, color: 'text-emerald-300' },
                { label: 'BASE ATK', val: activeRider.baseStats.atk, color: 'text-rose-300' },
                { label: 'BASE DEF', val: activeRider.baseStats.def, color: 'text-sky-300' },
                { label: 'BASE SPD', val: activeRider.baseStats.spd, color: 'text-amber-300' },
              ].map((st) => (
                <div key={st.label} className="bg-[#12172B] pixel-frame p-2">
                  <div className="text-[9px] text-slate-400">{st.label}</div>
                  <div className={`text-sm font-bold ${st.color} drop-shadow-[0_1px_0_#07090F]`}>{st.val.toLocaleString()}</div>
                </div>
              ))}
            </div>

            {/* SECRET Exclusive Evolution Summary */}
            {activeRider.secretExclusive && (
              <div className="bg-gradient-to-r from-[#231707] via-[#1B1028] to-[#12172B] border border-amber-400/70 p-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#FFD700] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    SECRET EXCLUSIVE · ปลดล็อกเฉพาะการแปลงร่าง Ex-Aid
                  </span>
                  <span className="text-[10px] font-mono text-amber-200">
                    ไม่อยู่ในตู้กาชาปกติ
                  </span>
                </div>
                <div className="text-[11px] text-slate-200 leading-snug">
                  เงื่อนไข: มี <strong className="text-white">Ex-Aid (PR-020)</strong> เลเวล <strong className="text-amber-300">Lv.100</strong> +{' '}
                  <strong className="text-white">Maximum Mighty X Gashat</strong> +{' '}
                  <strong className="text-[#FFD700]">Hyper Muteki Gashat</strong> (ชนะ Rider Chess #1 จำนวน 2 รอบ) และลงทีมร่วมกับ Ex-Aid ได้ทีละตัว
                </div>
              </div>
            )}

            {/* Final Form Upgrade Summary */}
            {activeRiderForm && (
              <div className="bg-[#1A1530] border border-amber-400/50 p-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-amber-300 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    FINAL FORM: {activeRiderForm.formName} [{activeRiderForm.badgeLabel}]
                  </span>
                  <span className="text-[10px] font-mono text-slate-300">
                    ปลดล็อกด้วย Hyper Form Catalyst (จาก Rider Tower Shop)
                  </span>
                </div>
                <div className="text-[11px] font-mono text-cyan-200 tabular-nums">
                  โบนัสเปลี่ยนร่าง: HP +{activeRiderForm.statBonus.hpPct}% · ATK +{activeRiderForm.statBonus.atkPct}% · DEF +{activeRiderForm.statBonus.defPct}% · SPD +{activeRiderForm.statBonus.spdAdd} · CRIT +{activeRiderForm.statBonus.critRateAdd}% / +{activeRiderForm.statBonus.critDmgAdd}%
                </div>
                <div className="text-[11px] text-slate-300">
                  ท่าขั้นสุดยอด: <strong className="text-amber-200">{activeRiderForm.enhancedUltimateName}</strong>
                </div>
              </div>
            )}

            {/* Skill Kit */}
            <div className="shrink-0 space-y-2">
              <div className="text-[11px] font-mono font-bold text-cyan-300 uppercase">
                SKILL &amp; COMBAT KIT ({effectivePreviewForm === 'FINAL' && activeRiderForm ? activeRiderForm.badgeLabel : 'BASE'})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { tag: 'BASIC', skill: effectiveRiderSkills.basicSkill, border: 'border-slate-600/60' },
                  { tag: 'ACTIVE', skill: effectiveRiderSkills.activeSkill, border: 'border-sky-500/50' },
                  { tag: 'ULTIMATE', skill: effectiveRiderSkills.ultimateSkill, border: 'border-amber-500/60' },
                ].map((s) => (
                  <div key={s.tag} className={`bg-[#111629] border ${s.border} p-2.5 space-y-1`}>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-amber-300 font-bold">{s.tag}</span>
                      <div className="flex items-center gap-2">
                        {s.tag === 'ULTIMATE' && hasCinematicUltimate(activeRider.id) && (
                          <button
                            onClick={() => {
                              soundFx.tap();
                              setPreviewUltimate(true);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-pink-600 hover:bg-pink-500 border border-pink-300/70 text-[10px] font-bold text-white cursor-pointer"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>ชมท่าไม้ตาย</span>
                          </button>
                        )}
                        {(() => {
                          const apLabel =
                            s.tag === 'BASIC'
                              ? `+${getBasicSkillApGain(s.skill)} AP`
                              : s.tag === 'ACTIVE'
                                ? `${getActiveSkillApCost(s.skill)} AP`
                                : (s.skill.apDelta ?? 0) > 0
                                  ? `0 AP (+${s.skill.apDelta} AP)`
                                  : '0 AP';
                          const isTwoAp = s.tag === 'ACTIVE' && getActiveSkillApCost(s.skill) >= 2;
                          return (
                            <span
                              className={`px-1.5 py-0.5 ${
                                isTwoAp
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                                  : s.tag === 'BASIC'
                                    ? 'bg-sky-500/15 text-sky-300'
                                    : s.tag === 'ACTIVE'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-amber-500/15 text-amber-200'
                              }`}
                            >
                              {apLabel}
                            </span>
                          );
                        })()}
                        <span className="text-slate-400">
                          {s.skill.multiplier > 0 ? `${Math.round(s.skill.multiplier * 100)}% ATK` : 'UTILITY'}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs font-bold text-white">{s.skill.name}</div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{s.skill.description}</p>
                  </div>
                ))}
                {effectiveRiderSkills.passiveSkill && (
                  <div className="bg-[#111629] border border-emerald-500/45 p-2.5 space-y-1">
                    <div className="text-[10px] font-mono text-emerald-300 font-bold">PASSIVE</div>
                    <div className="text-xs font-bold text-white">{effectiveRiderSkills.passiveSkill.name}</div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{effectiveRiderSkills.passiveSkill.description}</p>
                  </div>
                )}
              </div>
              {activeRider.eidolonNotes && activeRider.eidolonNotes.length > 0 && (
                <div className="bg-[#111629] border border-white/10 p-2.5 space-y-1">
                  <div className="text-[10px] font-mono text-amber-300 font-bold">AWAKENING / EIDOLONS</div>
                  <ul className="text-[11px] text-slate-300 space-y-0.5">
                    {activeRider.eidolonNotes.map((note, idx) => (
                      <li key={idx}>• {note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 6-Category Rider Buff Profile */}
              {(() => {
                const buffProfile = resolveRiderBuffProfile(activeRider, effectivePreviewForm);
                const auraDef = BUFF_MAP[buffProfile.aura];
                const passiveDef = BUFF_MAP[buffProfile.passive];
                return (
                  <div className="bg-[#111629] border border-cyan-500/40 p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-cyan-300 font-bold">COMBAT BUFF PROFILE (6-SYSTEM)</span>
                      <span className="text-slate-400">Aura · Passive · Active</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="bg-[#0B0E1A] border border-amber-400/35 p-2 flex items-center gap-2">
                        <BuffIcon id={auraDef.id} size={32} />
                        <div className="min-w-0">
                          <div className="text-[9px] font-mono text-amber-300">AURA · {BUFF_CATEGORY_MAP[auraDef.category].titleTh}</div>
                          <div className="text-xs font-bold text-white truncate">{auraDef.riderName}</div>
                          <div className="text-[10px] text-slate-300 truncate">{auraDef.combatEffect}</div>
                        </div>
                      </div>
                      <div className="bg-[#0B0E1A] border border-yellow-400/35 p-2 flex items-center gap-2">
                        <BuffIcon id={passiveDef.id} size={32} />
                        <div className="min-w-0">
                          <div className="text-[9px] font-mono text-yellow-300">PASSIVE · {BUFF_CATEGORY_MAP[passiveDef.category].titleTh}</div>
                          <div className="text-xs font-bold text-white truncate">{passiveDef.riderName}</div>
                          <div className="text-[10px] text-slate-300 truncate">{passiveDef.combatEffect}</div>
                        </div>
                      </div>
                    </div>
                    {buffProfile.activeBuffs.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {buffProfile.activeBuffs.map((bId) => {
                          const bd = BUFF_MAP[bId];
                          return (
                            <span
                              key={bId}
                              className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#0B0E1A] border border-white/15 text-[10px] text-slate-200"
                              title={bd.combatEffect}
                            >
                              <BuffIcon id={bId} size={18} />
                              <span className="font-semibold text-white">{bd.riderName}</span>
                              <span className="text-slate-400">· {bd.thLabel}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2 & 3: BOSSES & MONSTERS ==================== */}
      {(section === 'BOSSES' || section === 'MONSTERS') && (() => {
        const list = section === 'BOSSES' ? filteredBosses : filteredMonsters;
        const activeEntry = section === 'BOSSES' ? activeBoss : activeMonster;
        const sampleEnemy = toCodexEnemyDef(activeEntry);

        return (
          <div className="codex-split-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left List */}
            <div className="codex-left-col lg:col-span-5 bg-[#0B0E1A] border border-[#28314D] p-3 space-y-2.5">
              {section === 'BOSSES' && (
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'ALL' as const, label: 'ALL BOSSES' },
                      { id: 'FINAL_BOSS' as const, label: 'FINAL BOSS' },
                      { id: 'MINI_BOSS' as const, label: 'MINI BOSS' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        soundFx.tap();
                        setBossTierFilter(f.id);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-mono font-bold border cursor-pointer whitespace-nowrap ${
                        bossTierFilter === f.id
                          ? 'bg-rose-500 text-white border-rose-300'
                          : 'bg-[#12172B] text-slate-300 border-white/10 hover:border-white/30'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="codex-enemy-list flex-1 min-h-0 max-h-[540px] overflow-y-auto space-y-1.5 pr-1">
                {list.map((e) => {
                  const sel = e.id === activeEntry.id;
                  return (
                    <button
                      key={e.id}
                      onClick={() => {
                        soundFx.tap();
                        if (section === 'BOSSES') setSelectedBossId(e.id);
                        else setSelectedMonsterId(e.id);
                      }}
                      className={`w-full p-2.5 border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                        sel
                          ? 'bg-[#211322] border-rose-400'
                          : 'bg-[#101424] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="shrink-0 w-12 h-12 bg-[#090B14] border border-white/15 flex items-center justify-center">
                        <PixelSprite enemy={toCodexEnemyDef(e)} anim="IDLE" size={44} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                            <span className="truncate">
                              #{String(e.codexNumber).padStart(2, '0')} · {e.name}
                            </span>
                            {e.era.includes('My-th') && (
                              <span className="px-1 py-0.2 bg-rose-500/25 border border-rose-400/60 text-rose-200 text-[8px] font-mono shrink-0">
                                EVENT BOSS
                              </span>
                            )}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold shrink-0 ${
                              e.tier === 'FINAL_BOSS'
                                ? 'text-rose-300'
                                : e.tier === 'MINI_BOSS'
                                  ? 'text-amber-300'
                                  : 'text-emerald-300'
                            }`}
                          >
                            {e.tier.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{e.thTitle}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate inline-flex items-center gap-1">
                          <ElementIcon element={e.element} size={13} />
                          <span>{ELEMENT_META[e.element].shortTh} · Skill: {e.skillName}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
                {list.length === 0 && (
                  <div className="text-center py-8 text-xs text-slate-400">
                    ไม่พบข้อมูลศัตรูที่ตรงกับคำค้นหา
                  </div>
                )}
              </div>
            </div>

            {/* Right Enemy Inspector */}
            <div className="codex-right-col lg:col-span-7 bg-[#0B0E1A] border border-rose-500/45 p-4 space-y-4 min-w-0">
              <div className="codex-inspector-hero shrink-0 flex flex-col sm:flex-row items-center gap-4 bg-[#140F1C] border border-white/10 p-3.5">
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div className="codex-inspector-sprite w-32 h-32 bg-[#080B14] border border-rose-400/40 flex items-center justify-center relative">
                    <PixelSprite enemy={sampleEnemy} anim={previewAnim} size={104} />
                    <span className="absolute top-1 left-1.5 text-[9px] font-mono text-rose-300">
                      #{String(activeEntry.codexNumber).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1 max-w-[180px]">
                    {(activeEntry.spriteId === 'evolto-ultimate'
                      ? (['IDLE', 'RUN', 'DASH', 'ATTACK', 'SLASH', 'SKILL', 'FINISHER', 'DAMAGE'] as AnimState[])
                      : (['IDLE', 'ATTACK', 'SKILL'] as AnimState[])
                    ).map((a) => (
                      <button
                        key={a}
                        onClick={() => {
                          soundFx.tap();
                          setPreviewAnim(a);
                        }}
                        className={`px-1.5 py-0.5 text-[9px] font-mono border cursor-pointer ${
                          previewAnim === a
                            ? 'bg-rose-500 text-white border-rose-200 font-bold'
                            : 'bg-[#090C16] text-slate-400 border-white/10'
                        }`}
                      >
                        {activeEntry.spriteId === 'evolto-ultimate'
                          ? a === 'RUN'
                            ? 'HOVER'
                            : a === 'DASH'
                              ? 'WARP'
                              : a === 'SLASH'
                                ? 'SLAM'
                                : a === 'SKILL'
                                  ? 'CHARGE'
                                  : a === 'FINISHER'
                                    ? 'FINISH'
                                    : a === 'DAMAGE'
                                      ? 'HURT'
                                      : a
                          : a}
                      </button>
                    ))}
                  </div>
                  {activeEntry.spriteId === 'evolto-ultimate' && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setPreviewEvoltoUlt(true);
                      }}
                      className="mt-1 px-2.5 py-1 text-[10px] font-mono font-bold bg-gradient-to-r from-fuchsia-700 via-rose-600 to-amber-500 text-white border border-amber-200/80 cursor-pointer hover:brightness-110"
                    >
                      PREVIEW ULTIMATE
                    </button>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                  <div className="text-[11px] font-mono text-rose-300 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                    <ElementBadge element={activeEntry.element} size="xs" showThai />
                    <span>
                      {activeEntry.tier.replace('_', ' ')} · {activeEntry.era}
                    </span>
                    {activeEntry.era.includes('My-th') && (
                      <span className="px-1.5 py-0.5 bg-rose-500/25 border border-rose-400/60 text-rose-200 text-[9px] font-bold">
                        MY-TH EVENT BOSS
                      </span>
                    )}
                  </div>
                  <h3
                    className="text-xl font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activeEntry.name}
                  </h3>
                  <div className="text-xs font-semibold text-amber-200">{activeEntry.thTitle}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{activeEntry.description}</p>
                </div>
              </div>

              {/* Base Profile Stats */}
              <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
                {[
                  { label: 'REF HP', val: activeEntry.sampleHp, color: 'text-rose-300' },
                  { label: 'REF ATK', val: activeEntry.sampleAtk, color: 'text-orange-300' },
                  { label: 'REF DEF', val: activeEntry.sampleDef, color: 'text-sky-300' },
                  { label: 'REF SPD', val: activeEntry.sampleSpd, color: 'text-amber-300' },
                ].map((st) => (
                  <div key={st.label} className="bg-[#12172B] border border-white/10 p-2">
                    <div className="text-[9px] text-slate-400">{st.label}</div>
                    <div className={`text-sm font-bold ${st.color}`}>{st.val.toLocaleString()}</div>
                  </div>
                ))}
              </div>

              {(() => {
                const enemyKit = resolveEnemyKit(sampleEnemy);
                const skills = [
                  { label: 'BASIC', color: 'border-slate-500/40 text-slate-200', badge: 'bg-slate-600/40 text-slate-100', spec: enemyKit.basic },
                  ...(enemyKit.active
                    ? [{ label: 'ACTIVE', color: 'border-cyan-500/45 text-cyan-200', badge: 'bg-cyan-600/35 text-cyan-100', spec: enemyKit.active }]
                    : []),
                  ...(enemyKit.ultimate
                    ? [{ label: 'ULTIMATE', color: 'border-amber-500/55 text-amber-200', badge: 'bg-amber-600/35 text-amber-100', spec: enemyKit.ultimate }]
                    : []),
                ];
                return (
                  <div className="space-y-2.5">
                    {/* 6-System Buff Profile */}
                    <div className="bg-[#12172B] border border-fuchsia-500/35 p-3 space-y-2">
                      <div className="text-[10px] font-mono font-bold text-fuchsia-300 inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> 6-SYSTEM BUFF PROFILE & PASSIVE
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {enemyKit.passive.profileBuffs.map((bId) => {
                          const bDef = BUFF_MAP[bId];
                          return (
                            <div
                              key={bId}
                              className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#0B0E1A] border border-white/15"
                            >
                              <BuffIcon id={bId} size={20} />
                              <div className="leading-tight">
                                <div className="text-[10px] font-bold text-white">{bDef?.riderName || bId}</div>
                                <div className="text-[8.5px] font-mono text-slate-400">
                                  {bDef ? BUFF_CATEGORY_MAP[bDef.category]?.titleEn : ''}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="text-xs font-bold text-amber-200">{enemyKit.passive.name}</div>
                      <div className="text-[11px] text-slate-300 leading-relaxed">{enemyKit.passive.descTh}</div>
                    </div>

                    {/* Basic / Active / Ultimate Skills */}
                    <div className="grid grid-cols-1 gap-2">
                      {skills.map((item) => (
                        <div key={item.label} className={`bg-[#12172B] border ${item.color} p-2.5 space-y-1`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1.5">
                              <span className={`px-1.5 py-0.5 text-[9px] font-mono font-bold ${item.badge}`}>
                                {item.label}
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-white">{item.spec.name}</span>
                            </div>
                            <span className="text-[10px] font-mono text-rose-300">
                              {item.spec.multiplier > 0
                                ? `${Math.round(item.spec.multiplier * 100)}% ATK${item.spec.hits && item.spec.hits > 1 ? ` · ${item.spec.hits} ฮิต` : ''}`
                                : 'UTILITY / BUFF'}
                              {item.spec.cooldownTurns ? ` · CD ${item.spec.cooldownTurns}T` : ''}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 leading-relaxed">{item.spec.descTh}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#12172B] border border-white/10 p-3 space-y-1.5">
                  <div className="text-[10px] font-mono font-bold text-cyan-300">
                    พื้นที่ที่พบ (ENCOUNTER MODES)
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1">
                    {activeEntry.appearances.map((loc) => (
                      <li key={loc}>• {loc}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#102026] border border-emerald-500/40 p-3 space-y-1.5">
                  <div className="text-[10px] font-mono font-bold text-emerald-300 inline-flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" /> TACTICAL COUNTER TIP
                  </div>
                  <p className="text-xs text-emerald-100 leading-relaxed">{activeEntry.defeatTip}</p>
                  {getCountersForElement(activeEntry.element).length > 0 && (
                    <div className="pt-1.5 border-t border-emerald-500/25 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      <span className="text-emerald-300">แนะนำธาตุชนะทาง:</span>
                      {getCountersForElement(activeEntry.element).map((c) => (
                        <span
                          key={c.element}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-black/40 border border-emerald-400/50 text-white"
                        >
                          <ElementIcon element={c.element} size={14} />
                          {ELEMENT_META[c.element].shortTh} ×{c.multiplier.toFixed(1)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== TAB 4: RELICS (22 SETS) ==================== */}
      {section === 'RELICS' && (
        <div className="codex-relics-wrap space-y-4 min-w-0">
          <div className="codex-split-grid grid grid-cols-1 lg:grid-cols-12 gap-4 min-w-0">
            {/* Left Relic Set List */}
            <div className="codex-left-col lg:col-span-5 bg-[#0B0E1A] border border-[#28314D] p-3 min-w-0">
              <div className="codex-roster-list max-h-[560px] overflow-y-auto space-y-1.5 pr-1">
                {filteredRelics.map((setDef) => {
                  const sel = setDef.id === activeRelicSet.id;
                  const ownedCount = ownedCountBySet[setDef.id] || 0;
                  const setLocked = isRelicSetLocked(setDef.id);
                  return (
                    <button
                      key={setDef.id}
                      onClick={() => {
                        soundFx.tap();
                        setSelectedRelicSetId(setDef.id);
                      }}
                      className={`w-full p-2.5 border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                        sel
                          ? 'bg-[#17203A] border-amber-400'
                          : setDef.isSecret
                            ? 'bg-[#190D24] border-fuchsia-500/40 hover:border-fuchsia-400'
                            : 'bg-[#101424] border-white/10 hover:border-white/25'
                      } ${setLocked ? 'opacity-65' : ''}`}
                    >
                      <div
                        style={{
                          borderColor: RIDER_RELIC_VISUALS[setDef.id]?.frameBorder || '#64748B',
                          background: `linear-gradient(180deg, ${RIDER_RELIC_VISUALS[setDef.id]?.frameBgTop || '#12172B'}, ${RIDER_RELIC_VISUALS[setDef.id]?.frameBgBottom || '#090B14'})`,
                        }}
                        className={`shrink-0 border-2 p-1 grid grid-cols-2 gap-0.5 ${setLocked ? 'grayscale' : ''}`}
                      >
                        {(['helm', 'armor', 'weapon', 'relic'] as EquipSlot[]).map((sl) => (
                          <RelicIcon key={sl} setId={setDef.id} slot={sl} size={20} showSlotBadge={false} showRarityFrame={false} />
                        ))}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {setDef.codexNumber ? `#${String(setDef.codexNumber).padStart(2, '0')} · ` : ''}
                            {setDef.name}
                          </span>
                          <span className={`text-[10px] font-mono tabular-nums shrink-0 ${setLocked ? 'text-rose-300 font-bold' : 'text-cyan-300'}`}>
                            {setLocked ? (
                              <span className="inline-flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" /> ปิดชั่วคราว
                              </span>
                            ) : (
                              <>
                                {setDef.isSecret ? 'SECRET · ' : ''}
                                {ownedCount} ในคลัง
                              </>
                            )}
                          </span>
                        </div>
                        <div className="text-[11px] text-amber-200 truncate">
                          {setDef.riderSeries}
                          {setDef.weaponSummary ? ` · ${setDef.weaponSummary}` : ''}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          2-Pc: {setDef.twoPieceDesc} · 4-Pc: {setDef.fourPieceDesc}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {filteredRelics.length === 0 && (
                  <div className="text-center py-8 text-xs text-slate-400">
                    ไม่พบเซต Relic ที่ตรงกับคำค้นหา
                  </div>
                )}
              </div>
            </div>

            {/* Right Relic Set Inspector */}
            <div className="codex-right-col lg:col-span-7 bg-[#0B0E1A] border border-amber-500/45 p-4 space-y-4 min-w-0">
              {/* Themed Rider Equipment Set Header (inspired by IMG_3028 & IMG_3030) */}
              <div
                style={{
                  borderColor: RIDER_RELIC_VISUALS[activeRelicSet.id]?.frameBorder || '#D9B675',
                  background: `linear-gradient(180deg, ${RIDER_RELIC_VISUALS[activeRelicSet.id]?.frameBgTop || '#1A2040'}, ${RIDER_RELIC_VISUALS[activeRelicSet.id]?.frameBgBottom || '#0B0E1A'})`,
                }}
                className="border-2 p-4 space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1 text-center sm:text-left">
                    <div
                      style={{ color: RIDER_RELIC_VISUALS[activeRelicSet.id]?.frameBorder || '#FDE68A' }}
                      className="text-[11px] font-mono font-bold uppercase tracking-wider"
                    >
                      {activeRelicSet.codexNumber ? `HEISEI SET #${String(activeRelicSet.codexNumber).padStart(2, '0')}` : activeRelicSet.isSecret ? 'RAID EXCLUSIVE SECRET SET (0.002%)' : 'EXTRA RIDER SET'} · เซ็ตตรงตัว {getSignatureRiderLabel(activeRelicSet.id)}
                    </div>
                    <h3
                      className="text-xl font-bold text-[#F8F3E6] flex flex-wrap items-center justify-center sm:justify-start gap-2"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      <span>{activeRelicSet.name}</span>
                      {activeRelicSet.tierRarity && (
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-mono border ${RARITY_COLORS[activeRelicSet.tierRarity].bg} ${RARITY_COLORS[activeRelicSet.tierRarity].border} ${RARITY_COLORS[activeRelicSet.tierRarity].text}`}
                        >
                          {activeRelicSet.tierRarity}
                        </span>
                      )}
                      {isRelicSetLocked(activeRelicSet.id) && (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-rose-950/90 border border-rose-400/80 text-rose-200 inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" /> ปิดใช้งานชั่วคราว
                        </span>
                      )}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-200 tabular-nums">
                      {activeRelicSet.riderSeries} · มีอยู่ในคลัง: <strong className="text-emerald-300">{ownedCountBySet[activeRelicSet.id] || 0}</strong> ชิ้น
                    </div>
                  </div>
                </div>

                {/* 4 Matching Pixel Pieces Showcase */}
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {(['helm', 'armor', 'weapon', 'relic'] as EquipSlot[]).map((slot) => (
                    <div key={slot} className="bg-black/35 border border-white/15 p-2 flex flex-col items-center gap-1.5">
                      <RelicIcon setId={activeRelicSet.id} slot={slot} rarity="SSR" size={58} showSlotBadge={false} />
                      <span className="text-[10px] font-mono font-bold text-amber-200">
                        {RELIC_SLOT_META[slot].thLabel} ({RELIC_SLOT_META[slot].hsrName.toUpperCase()})
                      </span>
                    </div>
                  ))}
                </div>

                {/* Rarity Frame Preview Strip (inspired by IMG_3027) */}
                <div className="bg-black/30 border border-white/10 p-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-300 uppercase">กรอบความหายาก:</span>
                  <div className="flex items-center gap-2">
                    {(['R', 'SR', 'SSR', 'UR', 'SECRET'] as Rarity[]).map((rar) => (
                      <div key={rar} className="flex flex-col items-center gap-0.5">
                        <RelicIcon setId={activeRelicSet.id} slot="helm" rarity={rar} size={34} showSlotBadge={false} />
                        <span className={`text-[8px] font-mono font-bold ${RARITY_COLORS[rar].text}`}>{rar}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2-Piece & 4-Piece Bonuses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-[#12172B] border border-cyan-500/40 p-3 space-y-1">
                  <div className="text-[10px] font-mono font-bold text-cyan-300">2-PIECE SET BONUS</div>
                  <div className="text-sm font-bold text-white">{activeRelicSet.twoPieceDesc}</div>
                </div>
                <div className="bg-[#19152E] border border-amber-500/50 p-3 space-y-1">
                  <div className="text-[10px] font-mono font-bold text-amber-300">4-PIECE SET BONUS</div>
                  <div className="text-sm font-bold text-white">{activeRelicSet.fourPieceDesc}</div>
                </div>
              </div>

              {/* 4 Relic Pieces Lore */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono font-bold text-amber-300 uppercase">
                  4 ชิ้นส่วนอุปกรณ์ (หัว · ชุด · ถุงมือ · รองเท้า)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(['helm', 'armor', 'weapon', 'relic'] as EquipSlot[]).map((slot) => {
                    const slotMeta = RELIC_SLOT_META[slot];
                    const piece = activeRelicSet.pieces[slot];
                    const mainPool = getRelicMainStatPool(slot)
                      .map((k) => RELIC_STAT_LABELS[k].label)
                      .join(' / ');
                    return (
                      <div key={slot} className="bg-[#111629] border border-white/10 p-3 space-y-1.5">
                        <div className="flex items-center gap-2.5">
                          <RelicIcon setId={activeRelicSet.id} slot={slot} rarity="UR" size={46} showSlotBadge={false} />
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono text-cyan-300">
                              {slotMeta.thLabel} · {slotMeta.hsrName.toUpperCase()}
                            </div>
                            <div className="text-xs font-bold text-white truncate">{piece.name}</div>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">{piece.lore}</p>
                        <div className="text-[10px] font-mono text-amber-200/90">
                          Main Stat Pool: {mainPool}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Rider Gear Enhancement Guide Card */}
          <section className="codex-hide-compact bg-[#0B0E1A] border border-cyan-500/35 p-3.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-cyan-300">กฎการอัปเกรดอุปกรณ์ไรเดอร์:</strong> อัปเกรดได้สูงสุด +15 · ทุกขั้น +3 / +6 / +9 / +12 / +15 จะปลดล็อกหรือสุ่มเพิ่มค่า Sub-Stat · หาอุปกรณ์ได้จากโหมด Crisis, Tower, Dimension, Arena และ Raid (หรือหลอมที่ Bag → Belt Forge)
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB: ELEMENTS & DAMAGE FORMULA ==================== */}
      {section === 'ELEMENTS' && <ElementsCodexPanel save={save} searchQuery={search} />}

      {/* ==================== TAB: ITEMS & CURRENCIES ==================== */}
      {section === 'ITEMS' && <ItemsCodexPanel save={save} searchQuery={search} />}

      {/* ==================== TAB: GAME MODES & SYSTEM GUIDE ==================== */}
      {section === 'GUIDE' && <GameGuideCodexPanel commanderLevel={commanderLevel} />}

      {/* ==================== TAB 5: 6-CATEGORY BUFF SYSTEM ==================== */}
      {section === 'BUFFS' && <BuffCodexPanel searchQuery={search} />}

      {/* ==================== TAB 6: 11-TYPE ATTACK VFX STUDIO ==================== */}
      {section === 'ATTACK_VFX' && <AttackVfxCodexPanel searchQuery={search} />}
      {previewUltimate && activeRider && (
        <UltimateCutscene
          character={activeRider}
          formMode={previewForm}
          skillName={
            previewForm === 'FINAL' && activeRiderForm
              ? activeRiderForm.enhancedUltimateName
              : activeRider.ultimateSkill.name
          }
          showExplosionInCutscene
          onComplete={() => setPreviewUltimate(false)}
        />
      )}
      {previewEvoltoUlt && (() => {
        const targetRider = CHARACTERS.find((c) => c.id === 'PR-019') || activeRider;
        return (
          <EvoltoUltimateCutscene
            bossName="EVOLTO - BLACK HOLE APEX"
            skillName="SINGULARITY COLLAPSE"
            damageNumber={9999}
            targetHeroes={[
              {
                name: targetRider?.name || 'Kamen Rider Build',
                charDef: targetRider,
              },
            ]}
            allowAudio
            onComplete={() => setPreviewEvoltoUlt(false)}
          />
        );
      })()}
    </div>
  );
};

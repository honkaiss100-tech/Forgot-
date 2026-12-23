import React, { useState } from 'react';
import { Check, Flame, Layers, RefreshCw, Shield, Swords, Trash2, Users } from 'lucide-react';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { isCharLocked } from '../data/contentLocks';
import { getDisplayRiderName, getEffectiveSkills, getRiderFormDef } from '../data/riderForms';
import { PlayerSaveState, RiderFormMode, TutorialStep } from '../types/game';
import { computeHeroStats, computeTeamPower, RARITY_COLORS } from '../utils/gameLogic';
import { getConflictingTeamHeroId } from '../utils/mutekiUnlock';
import { soundFx } from '../utils/soundFx';
import { getActiveSkillApCost } from '../utils/combatBuffEngine';
import { PixelSprite } from './PixelSprite';
import { RoleBadge, RoleIcon } from './RoleBadge';
import { ElementIcon } from './ElementBadge';

interface TeamViewProps {
  save: PlayerSaveState;
  tutorialStep?: TutorialStep;
  onUpdateTeam: (nextTeam: (string | null)[]) => void;
  onStartBattle: () => void;
}

const SLOT_LABELS = [
  { code: '01', name: 'VANGUARD', desc: 'แนวหน้า · รับแรงปะทะ & เปิดคอมโบ' },
  { code: '02', name: 'CENTER', desc: 'แกนกลาง · สร้างจังหวะการ์ดสกิล' },
  { code: '03', name: 'REAR', desc: 'แนวหลัง · ซัพพอร์ต & ฟื้นฟูทีม' },
];

export const TeamView: React.FC<TeamViewProps> = ({
  save,
  tutorialStep,
  onUpdateTeam,
  onStartBattle,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [teamNotice, setTeamNotice] = useState<string | null>(null);

  const unlockedChars = CHARACTERS.filter((c) => !isCharLocked(c.id) && save.heroes[c.id]?.unlocked);
  const teamPower = computeTeamPower(save);
  const activeCount = save.teamIds.filter(Boolean).length;
  const isTutorialTeam = tutorialStep === 'NEED_TEAM';
  const requiredTeamCount = Math.min(3, unlockedChars.length);
  const isTutorialTeamReady = !isTutorialTeam || activeCount >= requiredTeamCount;

  const activeChars = save.teamIds
    .map((id) => (id ? CHARACTER_MAP[id] : null))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const hasTeamSupport = activeChars.some(
    (c) => c.activeSkill.target === 'TEAM_HEAL' || c.activeSkill.target === 'TEAM_DEF_BUFF'
  );

  const showNotice = (msg: string) => {
    setTeamNotice(msg);
    window.setTimeout(() => setTeamNotice(null), 3600);
  };

  const assignHeroToSlot = (charId: string) => {
    soundFx.tap();
    const next = [...save.teamIds];
    const existingIdx = next.indexOf(charId);
    const conflictId = getConflictingTeamHeroId(charId);
    const conflictIdx = conflictId ? next.indexOf(conflictId) : -1;

    const wasSlotEmpty = !next[selectedSlot];
    if (existingIdx !== -1 && existingIdx !== selectedSlot) {
      const prevInTarget = next[selectedSlot];
      next[existingIdx] = prevInTarget;
      next[selectedSlot] = charId;
    } else if (existingIdx === selectedSlot) {
      next[selectedSlot] = null;
    } else {
      next[selectedSlot] = charId;
      if (conflictIdx !== -1 && conflictIdx !== selectedSlot) {
        next[conflictIdx] = null;
        showNotice('ใส่ Ex-Aid และ Hyper Muteki ลงทีมพร้อมกันไม่ได้ — สลับตัวให้อัตโนมัติ');
      }
    }
    onUpdateTeam(next);

    // During tutorial, smoothly advance selection to the next empty slot after placing a rider
    if (isTutorialTeam && wasSlotEmpty && next[selectedSlot]) {
      const nextEmptyIdx = next.findIndex((id, idx) => idx !== selectedSlot && !id);
      if (nextEmptyIdx !== -1) {
        setSelectedSlot(nextEmptyIdx);
      }
    }
  };

  const handleAutoBestTeam = () => {
    soundFx.buff();
    const sorted = [...unlockedChars].sort((a, b) => {
      const pa = computeHeroStats(a, save.heroes[a.id], save.inventory, save.base?.research).power;
      const pb = computeHeroStats(b, save.heroes[b.id], save.inventory, save.base?.research).power;
      return pb - pa;
    });
    const picked: string[] = [];
    for (const c of sorted) {
      if (picked.length >= 3) break;
      const conflict = getConflictingTeamHeroId(c.id);
      if (conflict && picked.includes(conflict)) continue;
      picked.push(c.id);
    }
    const best = [picked[0] || null, picked[1] || null, picked[2] || null];
    onUpdateTeam(best);
  };

  return (
    <div className="team-root space-y-3 sm:space-y-4">
      {isTutorialTeam && (
        <section
          className={`border-2 px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 ${
            isTutorialTeamReady
              ? 'bg-emerald-950/90 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.28)]'
              : 'bg-gradient-to-r from-amber-950/95 via-[#1C1936]/95 to-amber-950/95 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.22)]'
          }`}
        >
          <div className="space-y-0.5 min-w-0">
            <div
              className={`text-xs sm:text-sm font-bold tracking-wide ${
                isTutorialTeamReady ? 'text-emerald-300' : 'text-amber-300'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isTutorialTeamReady
                ? `TUTORIAL 2/2 · ทีมครบแล้ว (${activeCount}/${requiredTeamCount})`
                : `TUTORIAL 2/2 · จัดทีมต่อสู้ (${activeCount}/${requiredTeamCount})`}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed">
              {isTutorialTeamReady ? (
                <>
                  ลองสลับปรับตำแหน่ง VANGUARD / CENTER / REAR ได้ตามต้องการ เมื่อพร้อมแล้วกดปุ่ม{' '}
                  <strong className="text-amber-300">ENTER COMBAT</strong> ด้านขวาเพื่อออกรบ!
                </>
              ) : (
                <>
                  เลือกไรเดอร์ด้านล่างใส่ลงช่อง{' '}
                  <strong className="text-amber-300">{SLOT_LABELS[selectedSlot].name} (Slot {selectedSlot + 1})</strong>{' '}
                  ให้ครบ <strong className="text-white">{requiredTeamCount} ตัว</strong> (แนะนำใส่ไรเดอร์ SSR สาย DPS เป็นตัวทำดาเมจหลัก)
                </>
              )}
            </p>
          </div>
          <span className="font-mono text-xs font-bold px-2.5 py-1 bg-[#090C14]/85 border border-white/15 text-amber-200 shrink-0 tabular-nums">
            {activeCount}/{requiredTeamCount} คน
          </span>
        </section>
      )}

      {/* HSR PARTY SETUP HEADER + ACTION BAR */}
      <section className="team-setup-section bg-[#0B0E1A]/95 border border-[#D9B675]/45 p-3 sm:p-5 space-y-3 sm:space-y-4">
        <div className="team-header-row flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-[#232B45] pb-2 sm:pb-3">
          <div>
            <div className="team-hide-compact text-[10px] font-mono tracking-widest text-[#D9B675] uppercase">
              ASTRAL EXPRESS SQUAD · AP DECK {activeCount}/3
            </div>
            <h1 className="team-title text-base sm:text-xl font-bold text-[#F1EDE4] leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
              PARTY FORMATION
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="bg-[#12172B] border border-[#D9B675]/40 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-mono tabular-nums">
              <span className="text-slate-400 mr-1.5">TEAM PWR</span>
              <strong className="text-[#FDE68A]">{teamPower.toLocaleString()}</strong>
            </div>

            <button
              disabled={unlockedChars.length === 0}
              onClick={handleAutoBestTeam}
              className="team-action-btn min-h-[40px] px-3.5 py-1.5 text-xs font-semibold bg-[#171E36] hover:bg-[#212B4D] disabled:opacity-45 text-[#D9B675] border border-[#D9B675]/45 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Auto-Form Best</span>
            </button>

            <button
              onClick={() => {
                soundFx.tap();
                onUpdateTeam([null, null, null]);
              }}
              className="team-action-btn min-h-[40px] px-3 py-1.5 text-xs font-medium bg-[#14192B] hover:bg-[#1E253D] text-slate-300 border border-[#2C3552] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>

            <button
              disabled={activeCount === 0 || (isTutorialTeam && !isTutorialTeamReady)}
              onClick={() => {
                if (activeCount === 0 || (isTutorialTeam && !isTutorialTeamReady)) return;
                soundFx.tap();
                onStartBattle();
              }}
              className={`team-action-btn min-h-[40px] px-5 py-1.5 text-xs font-bold bg-[#D9B675] hover:bg-[#FDE68A] disabled:opacity-40 disabled:cursor-not-allowed text-[#090B14] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isTutorialTeam && isTutorialTeamReady
                  ? 'ring-4 ring-amber-200 animate-pulse shadow-[0_0_24px_rgba(250,204,21,0.55)]'
                  : ''
              }`}
            >
              <Swords className="w-4 h-4" />
              <span>
                {isTutorialTeam && !isTutorialTeamReady
                  ? `จัดทีมให้ครบ (${activeCount}/${requiredTeamCount})`
                  : 'ENTER COMBAT'}
              </span>
            </button>
          </div>
        </div>

        {/* 3 HSR ASTRAL DEPLOYMENT PEDESTALS */}
        <div className="flex sm:grid sm:grid-cols-3 gap-2 sm:gap-3 overflow-x-auto no-scrollbar pb-0.5">
          {save.teamIds.map((charId, idx) => {
            const isSelected = selectedSlot === idx;
            const char = charId ? CHARACTER_MAP[charId] : null;
            const prog = charId ? save.heroes[charId] : null;
            const stats = char && prog ? computeHeroStats(char, prog, save.inventory, save.base?.research) : null;
            const slotMeta = SLOT_LABELS[idx];

            return (
              <div
                key={idx}
                onClick={() => {
                  soundFx.tap();
                  setSelectedSlot(idx);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedSlot(idx);
                }}
                className={`team-slot-card relative p-2.5 sm:p-3 border-2 transition-all cursor-pointer flex flex-col justify-start min-h-[144px] sm:min-h-[168px] min-w-[200px] sm:min-w-0 shrink-0 ${
                  isSelected
                    ? 'border-[#FDE68A] bg-[radial-gradient(circle_at_top,rgba(217,182,117,0.16),rgba(13,17,31,0.98))]'
                    : 'border-[#27314F] bg-[#0E1220] hover:border-[#D9B675]/60'
                }`}
              >
                <div className="team-slot-header flex items-center justify-between text-xs border-b border-[#222B45] pb-1.5 sm:pb-2">
                  <div>
                    <span className="font-mono font-bold text-[#FDE68A] mr-1.5">{slotMeta.code}</span>
                    <span className="font-bold text-slate-200 tracking-wide">{slotMeta.name}</span>
                  </div>
                  {char && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        soundFx.tap();
                        const next = [...save.teamIds];
                        next[idx] = null;
                        onUpdateTeam(next);
                      }}
                      className="text-[11px] text-rose-300 hover:text-rose-200 underline cursor-pointer px-1.5 py-0.5"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {char && prog && stats ? (() => {
                  const fm: RiderFormMode = prog.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
                  const fd = fm === 'FINAL' ? getRiderFormDef(char.id) : null;
                  const effSkills = getEffectiveSkills(char, fm);
                  return (
                  <div className="team-slot-body space-y-2 my-1.5 sm:my-2">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="team-slot-sprite p-1 bg-[#090C16] border border-[#2C3654] shrink-0">
                        <PixelSprite
                          character={char}
                          mode="FULL_BODY"
                          anim="IDLE"
                          size={82}
                          formMode={fm}
                          customImageUrl={prog.customFullBodyImage}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-sm font-bold text-[#F1EDE4] truncate flex items-center gap-1.5">
                          <span className="truncate">{getDisplayRiderName(char, fm)}</span>
                          {fd && (
                            <span className="px-1 bg-amber-400/20 border border-amber-400 text-amber-300 font-mono text-[9px] shrink-0">
                              {fd.badgeLabel}
                            </span>
                          )}
                          {char.isLimited && (
                            <span className="px-1 bg-teal-500/20 border border-teal-400/60 text-teal-200 font-mono text-[9px] shrink-0">
                              LIMITED
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-sky-300 flex items-center gap-1.5 flex-wrap">
                          <RoleBadge role={char.role} size="xs" />
                          <span className="inline-flex items-center gap-1 truncate">
                            <ElementIcon element={char.element} size={13} />
                            {char.rarity} · Lv.{prog.level} · {char.element}
                          </span>
                        </div>
                        {char.preferredPositions?.length && (
                          <div className="team-hide-compact text-[9px] font-mono text-teal-300 truncate">
                            Fit: {char.preferredPositions.join(' / ')}
                          </div>
                        )}
                        <div className="team-slot-stats grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] font-mono tabular-nums pt-0.5">
                          <span className="text-emerald-300">HP {stats.hp}</span>
                          <span className="text-rose-300">ATK {stats.atk}</span>
                          <span className="text-sky-300">DEF {stats.def}</span>
                          <span className="text-amber-300">SPD {stats.spd}</span>
                        </div>
                      </div>
                    </div>

                    {/* Active & Ultimate skills contributed by this Rider */}
                    <div className="team-slot-skills bg-[#080B14] border border-[#242C46] p-1.5 sm:p-2 text-[9.5px] sm:text-[10px] font-mono space-y-0.5">
                      <div className="flex items-center justify-between text-sky-300 truncate">
                        <span>[{getActiveSkillApCost(effSkills.activeSkill)} AP] {fd ? fd.enhancedSkillName : effSkills.activeSkill.name}</span>
                        <span className="text-slate-400">SKILL</span>
                      </div>
                      <div className="flex items-center justify-between text-amber-300 truncate">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3 h-3 shrink-0" />
                          <span>
                            [{(effSkills.ultimateSkill.apDelta ?? 0) > 0 ? `+${effSkills.ultimateSkill.apDelta}` : '0'} AP]{' '}
                            {fd ? fd.enhancedUltimateName : effSkills.ultimateSkill.name}
                          </span>
                        </span>
                        <span className="text-amber-200">EGO</span>
                      </div>
                      {effSkills.passiveSkill && (
                        <div className="flex items-center justify-between text-teal-300 truncate">
                          <span>✦ {effSkills.passiveSkill.name}</span>
                          <span className="text-teal-200">PASSIVE</span>
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })() : (
                  <div className="my-auto flex flex-col items-center justify-center gap-1.5 text-slate-500 py-6 text-center">
                    <Users className="w-6 h-6" />
                    <span className="text-xs font-semibold text-slate-300">Empty Pedestal</span>
                    <span className="text-[10px] text-slate-500">{slotMeta.desc}</span>
                  </div>
                )}

                {isSelected && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FDE68A]" />}
              </div>
            );
          })}
        </div>

        {/* Rider AP Deck & Synergy Bar */}
        <div className="team-ap-bar bg-[#121024] border border-cyan-500/40 px-3 py-1.5 sm:px-3.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-cyan-200">
            <Layers className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>
              <strong>Rider AP System:</strong> เริ่มต้น 3 AP (สูงสุด 5 AP) · สกิลในทีม ({activeCount * 2} สกิล) ·{' '}
              {hasTeamSupport ? (
                <span className="text-emerald-300 font-semibold">มีสายฮีล/กางโล่พร้อม</span>
              ) : (
                <span className="text-amber-300">สายบุกเน้นคอมโบดาเมจ</span>
              )}
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-300">
            กำลังเลือกตำแหน่ง: <strong className="text-[#FDE68A]">Slot {selectedSlot + 1}</strong>
          </span>
        </div>

        {teamNotice && (
          <div className="bg-amber-950/75 border border-amber-400/80 px-3.5 py-2 text-xs font-mono text-amber-200">
            {teamNotice}
          </div>
        )}
      </section>

      {/* HSR ROSTER SELECTOR GRID */}
      <section className="team-setup-section bg-[#0B0E1A]/95 border border-[#28314D] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-bold text-[#FDE68A] inline-flex items-center gap-2">
            <Shield className="w-4 h-4" />
            <span>เลือก Rider ลง {SLOT_LABELS[selectedSlot].name} (Slot {selectedSlot + 1})</span>
          </h2>
          <span className="text-[11px] sm:text-xs font-mono text-slate-400">{unlockedChars.length} Riders Unlocked</span>
        </div>

        {unlockedChars.length === 0 ? (
          <div className="bg-[#0E1220] border border-[#242B42] p-6 text-center text-xs text-slate-300">
            ยังไม่มี Rider ในคลัง — กรุณาไปที่หน้า <strong className="text-[#FDE68A]">SUMMON</strong> เพื่อสุ่มปลดล็อกตัวละครแรกของคุณก่อน
          </div>
        ) : (
          <div className="team-roster-grid grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-7 gap-1.5 sm:gap-2">
            {unlockedChars.map((char) => {
              const prog = save.heroes[char.id];
              const stats = computeHeroStats(char, prog, save.inventory, save.base?.research);
              const inSlotIdx = save.teamIds.indexOf(char.id);
              const conflictId = getConflictingTeamHeroId(char.id);
              const hasConflictInTeam = Boolean(conflictId && save.teamIds.includes(conflictId));
              const rc = RARITY_COLORS[char.rarity];

              const isRecommendedDps =
                isTutorialTeam &&
                inSlotIdx === -1 &&
                char.rarity === 'SSR' &&
                char.role === 'DPS' &&
                activeCount < requiredTeamCount;

              return (
                <button
                  key={char.id}
                  onClick={() => assignHeroToSlot(char.id)}
                  className={`team-roster-card p-1.5 sm:p-2.5 border text-left transition-all cursor-pointer flex flex-col items-center ${
                    inSlotIdx !== -1
                      ? 'border-[#FDE68A] bg-[#1C233D] ring-1 ring-[#D9B675]/60'
                      : isRecommendedDps
                        ? 'border-amber-300 bg-[#221E33] ring-2 ring-amber-300/80 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                        : `${rc.border} bg-[#0F1322] hover:bg-[#171E35]`
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px]">
                    <span className={`font-mono font-bold ${char.isLimited ? 'text-teal-300' : rc.text}`}>
                      {char.rarity === 'SECRET' ? 'SECRET' : char.isLimited ? 'LTD SSR' : char.rarity}
                    </span>
                    {inSlotIdx !== -1 ? (
                      <span className="font-mono font-bold text-[#FDE68A] inline-flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> S{inSlotIdx + 1}
                      </span>
                    ) : isRecommendedDps ? (
                      <span className="px-1 bg-amber-400 text-[#090B14] font-mono text-[8.5px] font-bold">
                        แนะนำ
                      </span>
                    ) : hasConflictInTeam ? (
                      <span className="font-mono text-[9px] text-amber-300">
                        {char.id === 'PR-020M' ? 'สลับแทน Ex-Aid' : 'สลับแทน Muteki'}
                      </span>
                    ) : (
                      <span className="font-mono tabular-nums text-slate-400">Lv.{prog.level}</span>
                    )}
                  </div>

                  <span className="team-roster-sprite inline-flex relative">
                    <PixelSprite
                      character={char}
                      mode="FULL_BODY"
                      anim="IDLE"
                      size={64}
                      formMode={prog.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE'}
                      customImageUrl={prog.customFullBodyImage}
                    />
                    <span className="absolute -bottom-0.5 -right-1 bg-[#090B14]/90 border border-white/15 p-[1px] leading-none">
                      <RoleIcon role={char.role} size={15} glow={false} />
                    </span>
                  </span>

                  <div className="w-full text-center mt-1">
                    <div className="text-xs font-bold text-[#F1EDE4] truncate">
                      {getDisplayRiderName(char, prog.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE')}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-400">
                      {char.role} · {stats.power.toLocaleString()}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

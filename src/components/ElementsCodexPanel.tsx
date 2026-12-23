import React, { useMemo, useState } from 'react';
import { Calculator, Flame, Info, Shield, Sparkles, Swords } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { ElementType, PlayerSaveState } from '../types/game';
import {
  computeFinalElementalDamage,
  ELEMENTS,
  ELEMENT_META,
  getCountersForElement,
  getElementalMatchup,
} from '../utils/elementSystem';
import { soundFx } from '../utils/soundFx';
import { ElementBadge, ElementIcon } from './ElementBadge';
import { PixelSprite } from './PixelSprite';

interface ElementsCodexPanelProps {
  save: PlayerSaveState;
  searchQuery?: string;
}

export const ElementsCodexPanel: React.FC<ElementsCodexPanelProps> = ({
  save,
  searchQuery = '',
}) => {
  const [selectedEl, setSelectedEl] = useState<ElementType>('Wind');
  const [calcAttacker, setCalcAttacker] = useState<ElementType>('Fire');
  const [calcDefender, setCalcDefender] = useState<ElementType>('Wind');
  const [calcAtk, setCalcAtk] = useState<number>(350);
  const [calcSkillPct, setCalcSkillPct] = useState<number>(200);
  const [calcDef, setCalcDef] = useState<number>(120);
  const [calcCrit, setCalcCrit] = useState<boolean>(false);
  const [calcCritDmg, setCalcCritDmg] = useState<number>(150);

  const q = searchQuery.trim().toLowerCase();

  const visibleElements = useMemo(() => {
    if (!q) return ELEMENTS;
    return ELEMENTS.filter((el) => {
      const m = ELEMENT_META[el];
      return (
        m.labelEn.toLowerCase().includes(q) ||
        m.labelTh.toLowerCase().includes(q) ||
        m.descTh.toLowerCase().includes(q) ||
        (m.specialNoteTh?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [q]);

  const calcResult = useMemo(() => {
    const low = computeFinalElementalDamage({
      atk: calcAtk,
      skillMult: calcSkillPct / 100,
      defenderDef: calcDef,
      attackerElement: calcAttacker,
      defenderElement: calcDefender,
      critMult: calcCrit ? calcCritDmg / 100 : 1,
      variance: 0.94,
      minDamageFloor: 15,
    });
    const mid = computeFinalElementalDamage({
      atk: calcAtk,
      skillMult: calcSkillPct / 100,
      defenderDef: calcDef,
      attackerElement: calcAttacker,
      defenderElement: calcDefender,
      critMult: calcCrit ? calcCritDmg / 100 : 1,
      variance: 1.0,
      minDamageFloor: 15,
    });
    const high = computeFinalElementalDamage({
      atk: calcAtk,
      skillMult: calcSkillPct / 100,
      defenderDef: calcDef,
      attackerElement: calcAttacker,
      defenderElement: calcDefender,
      critMult: calcCrit ? calcCritDmg / 100 : 1,
      variance: 1.06,
      minDamageFloor: 15,
    });
    return { low, mid, high };
  }, [calcAtk, calcSkillPct, calcDef, calcAttacker, calcDefender, calcCrit, calcCritDmg]);

  const ridersOfSelected = useMemo(
    () => CHARACTERS.filter((c) => c.element === selectedEl),
    [selectedEl]
  );

  const selectedMeta = ELEMENT_META[selectedEl];
  const countersForSelected = getCountersForElement(selectedEl);

  const coreCycle: ElementType[] = ['Fire', 'Wind', 'Earth', 'Lightning', 'Water'];

  return (
    <div className="space-y-4 min-w-0">
      {/* Intro Hero Banner */}
      <section className="bg-[#0B0E1A] pixel-frame-gold p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono tracking-widest text-amber-300 uppercase">
              ELEMENTAL COMBAT GUIDE · ระบบ 8 ธาตุ &amp; สูตรคำนวณดาเมจ
            </div>
            <h3
              className="text-base sm:text-lg font-bold text-white flex items-center gap-2 mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Flame className="w-4 h-4 text-orange-400" />
              <span>ตารางแพ้-ชนะ 8 ธาตุ &amp; เครื่องคิดเลขดาเมจ</span>
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
            <span className="px-2 py-1 bg-fuchsia-950/70 border border-fuchsia-400/70 text-fuchsia-200">
              แสง ↔ เงา: ×2.0
            </span>
            <span className="px-2 py-1 bg-emerald-950/70 border border-emerald-400/70 text-emerald-200">
              ชนะทาง: ×1.5
            </span>
            <span className="px-2 py-1 bg-amber-950/70 border border-amber-400/70 text-amber-200">
              ธาตุเดียวกัน: ×1.2
            </span>
            <span className="px-2 py-1 bg-rose-950/70 border border-rose-400/70 text-rose-200">
              แพ้ทาง: ×0.75
            </span>
          </div>
        </div>

        {/* Visual Cycle Strip */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
          <div className="xl:col-span-7 bg-[#101628] border border-cyan-500/35 p-3 space-y-2">
            <div className="text-[10px] font-mono font-bold text-cyan-300 uppercase">
              วงจร 5 ธาตุหลัก (ชนะทาง +50% · แพ้ทาง -25%)
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 py-1">
              {coreCycle.map((el, idx) => (
                <React.Fragment key={el}>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setSelectedEl(el);
                    }}
                    className={`flex flex-col items-center gap-1 p-1.5 border cursor-pointer transition-colors ${
                      selectedEl === el
                        ? 'bg-[#1D2847] border-amber-400'
                        : 'bg-[#090D18] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <ElementIcon element={el} size={36} glow />
                    <span className={`text-[10px] font-mono font-bold ${ELEMENT_META[el].textClass}`}>
                      {ELEMENT_META[el].labelTh}
                    </span>
                  </button>
                  <span className="text-emerald-400 font-mono text-sm font-bold" aria-hidden="true">
                    {idx < coreCycle.length - 1 ? '▶' : '↻'}
                  </span>
                </React.Fragment>
              ))}
            </div>
            <div className="text-[11px] text-slate-300 text-center">
              ไฟ &gt; ลม &gt; ดิน &gt; สายฟ้า &gt; น้ำ &gt; ไฟ (ย้อนศรโดนลดดาเมจเหลือ ×0.75)
            </div>
          </div>

          <div className="xl:col-span-5 bg-[#121126] border border-purple-500/40 p-3 space-y-2">
            <div className="text-[10px] font-mono font-bold text-purple-300 uppercase">
              3 ธาตุพิเศษ (Special Elements)
            </div>
            <div className="flex items-center justify-center gap-3 py-1">
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setSelectedEl('Light');
                }}
                className={`flex flex-col items-center gap-1 p-1.5 border cursor-pointer ${
                  selectedEl === 'Light' ? 'bg-[#2A2310] border-yellow-300' : 'bg-[#090D18] border-white/10'
                }`}
              >
                <ElementIcon element="Light" size={34} glow />
                <span className="text-[10px] font-mono font-bold text-yellow-200">แสง</span>
              </button>
              <div className="text-center font-mono">
                <div className="text-xs font-bold text-amber-300">↔ ×2.0</div>
                <div className="text-[9px] text-slate-400">สวนกลับกัน</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setSelectedEl('Shadow');
                }}
                className={`flex flex-col items-center gap-1 p-1.5 border cursor-pointer ${
                  selectedEl === 'Shadow' ? 'bg-[#221436] border-purple-400' : 'bg-[#090D18] border-white/10'
                }`}
              >
                <ElementIcon element="Shadow" size={34} glow />
                <span className="text-[10px] font-mono font-bold text-purple-300">เงา</span>
              </button>
              <div className="w-px h-10 bg-white/15" />
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setSelectedEl('Psychic');
                }}
                className={`flex flex-col items-center gap-1 p-1.5 border cursor-pointer ${
                  selectedEl === 'Psychic' ? 'bg-[#2D1333] border-fuchsia-400' : 'bg-[#090D18] border-white/10'
                }`}
              >
                <ElementIcon element="Psychic" size={34} glow />
                <span className="text-[10px] font-mono font-bold text-fuchsia-300">พลังจิต</span>
              </button>
            </div>
            <div className="text-[11px] text-fuchsia-200 text-center">
              พลังจิต: ชนะเงา ×1.5 · <strong>ข้าม DEF 20%</strong> · ไม่แพ้ 5 ธาตุหลัก
            </div>
          </div>
        </div>
      </section>

      {/* 8 Element Cards Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {visibleElements.map((el) => {
          const m = ELEMENT_META[el];
          const active = selectedEl === el;
          const count = CHARACTERS.filter((c) => c.element === el).length;
          return (
            <button
              key={el}
              type="button"
              onClick={() => {
                soundFx.tap();
                setSelectedEl(el);
                setCalcAttacker(el);
              }}
              className={`p-3 border text-left transition-all cursor-pointer space-y-2 ${
                active
                  ? 'bg-[#17223D] border-amber-400 shadow-[0_0_0_1px_rgba(250,204,21,0.5)]'
                  : 'bg-[#0B0E1A] border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ElementIcon element={el} size={42} glow={active} />
                <div className="min-w-0">
                  <div className={`text-xs font-mono font-bold ${m.textClass}`}>
                    {m.labelEn}
                  </div>
                  <div className="text-sm font-bold text-white">{m.labelTh}</div>
                  <div className="text-[10px] font-mono text-slate-400">
                    ไรเดอร์ {count} ตัว
                  </div>
                </div>
              </div>
              <div className="text-[10px] text-slate-300 leading-snug space-y-1">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-emerald-300 font-mono">ชนะ:</span>
                  {m.strongAgainst.map((s) => (
                    <span key={s} className="inline-flex items-center gap-0.5 text-emerald-200">
                      <ElementIcon element={s} size={13} />
                      <span>{ELEMENT_META[s].shortTh}</span>
                    </span>
                  ))}
                  {m.strongAgainst.length === 0 && <span className="text-slate-400">-</span>}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-rose-300 font-mono">แพ้:</span>
                  {m.weakAgainst.map((w) => (
                    <span key={w} className="inline-flex items-center gap-0.5 text-rose-200">
                      <ElementIcon element={w} size={13} />
                      <span>{ELEMENT_META[w].shortTh}</span>
                    </span>
                  ))}
                  {m.weakAgainst.length === 0 && (
                    <span className="text-fuchsia-200">ไม่แพ้ทาง</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Selected Element Riders Showcase */}
      <section className="bg-[#0B0E1A] pixel-frame border-cyan-500/40 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ElementIcon element={selectedEl} size={32} glow />
            <div>
              <div className="text-xs sm:text-sm font-bold text-white">
                มาสค์ไรเดอร์ธาตุ {selectedMeta.labelEn} / {selectedMeta.labelTh} ({ridersOfSelected.length} ตัว)
              </div>
              <div className="text-[11px] text-slate-300">{selectedMeta.descTh}</div>
            </div>
          </div>
          {countersForSelected.length > 0 && (
            <div className="flex items-center gap-1.5 text-[10px] font-mono bg-[#1A1024] border border-rose-500/40 px-2 py-1">
              <span className="text-rose-300">แพ้ทาง:</span>
              {countersForSelected.map((c) => (
                <span key={c.element} className="inline-flex items-center gap-1 text-white">
                  <ElementIcon element={c.element} size={15} />
                  <span>
                    {ELEMENT_META[c.element].shortTh} ×{c.multiplier.toFixed(1)}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
          {ridersOfSelected.map((r) => {
            const owned = Boolean(save.heroes[r.id]?.unlocked);
            return (
              <div
                key={r.id}
                className={`p-2 border flex items-center gap-2 ${
                  owned
                    ? 'bg-[#121B31] border-emerald-500/40'
                    : 'bg-[#0E1220] border-white/10 opacity-80'
                }`}
              >
                <div className="w-10 h-10 bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
                  <PixelSprite character={r} mode="BATTLE" anim="IDLE" size={34} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{r.name}</div>
                  <div className="text-[10px] font-mono text-amber-200 truncate">
                    {r.rarity} · {r.role}
                  </div>
                  <div className={`text-[9px] font-mono ${owned ? 'text-emerald-300' : 'text-slate-500'}`}>
                    {owned ? `OWNED LV.${save.heroes[r.id].level}` : 'LOCKED'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Damage Formula & Calculator */}
      <section className="bg-[#0B0E1A] pixel-frame border-amber-500/50 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-bold text-amber-300 inline-flex items-center gap-2">
            <Calculator className="w-4 h-4" />
            <span>สูตรคำนวณดาเมจ &amp; เครื่องจำลอง (Damage Calculator)</span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            ใช้สูตรจริงในระบบต่อสู้ทุกโหมด
          </span>
        </div>

        <div className="bg-[#080B14] border border-cyan-500/40 p-2.5 text-center font-mono text-xs sm:text-sm text-cyan-200">
          FINAL DAMAGE = ( ATK × Skill% − DEF ) × Element_Multiplier × Crit_Mult × Variance
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Controls */}
          <div className="lg:col-span-7 bg-[#111629] border border-white/10 p-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono text-emerald-300 mb-1">
                  ธาตุผู้โจมตี (ATTACKER)
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {ELEMENTS.map((el) => (
                    <button
                      key={el}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setCalcAttacker(el);
                      }}
                      className={`p-1 border flex flex-col items-center cursor-pointer ${
                        calcAttacker === el
                          ? 'bg-emerald-950/80 border-emerald-300'
                          : 'bg-[#090C16] border-white/10'
                      }`}
                    >
                      <ElementIcon element={el} size={22} />
                      <span className="text-[8px] font-mono text-slate-200 mt-0.5">
                        {ELEMENT_META[el].shortTh}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-mono text-rose-300 mb-1">
                  ธาตุเป้าหมาย (DEFENDER)
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {ELEMENTS.map((el) => (
                    <button
                      key={el}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setCalcDefender(el);
                      }}
                      className={`p-1 border flex flex-col items-center cursor-pointer ${
                        calcDefender === el
                          ? 'bg-rose-950/80 border-rose-300'
                          : 'bg-[#090C16] border-white/10'
                      }`}
                    >
                      <ElementIcon element={el} size={22} />
                      <span className="text-[8px] font-mono text-slate-200 mt-0.5">
                        {ELEMENT_META[el].shortTh}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">ATK ผู้โจมตี</span>
                <input
                  type="number"
                  min={1}
                  max={99999}
                  value={calcAtk}
                  onChange={(e) => setCalcAtk(Math.max(1, Number(e.target.value) || 0))}
                  className="w-full px-2 py-1.5 bg-[#080B14] border border-white/20 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">Skill%</span>
                <input
                  type="number"
                  min={10}
                  max={2000}
                  value={calcSkillPct}
                  onChange={(e) => setCalcSkillPct(Math.max(10, Number(e.target.value) || 100))}
                  className="w-full px-2 py-1.5 bg-[#080B14] border border-white/20 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">DEF เป้าหมาย</span>
                <input
                  type="number"
                  min={0}
                  max={99999}
                  value={calcDef}
                  onChange={(e) => setCalcDef(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2 py-1.5 bg-[#080B14] border border-white/20 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">Crit DMG%</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCalcCrit((v) => !v)}
                    className={`px-2 py-1.5 border text-[10px] font-bold cursor-pointer shrink-0 ${
                      calcCrit
                        ? 'bg-amber-400 text-[#090B14] border-amber-200'
                        : 'bg-[#080B14] text-slate-400 border-white/15'
                    }`}
                  >
                    {calcCrit ? 'CRIT' : 'OFF'}
                  </button>
                  <input
                    type="number"
                    min={100}
                    max={500}
                    value={calcCritDmg}
                    onChange={(e) => setCalcCritDmg(Math.max(100, Number(e.target.value) || 150))}
                    className="w-full min-w-0 px-1.5 py-1.5 bg-[#080B14] border border-white/20 text-white"
                  />
                </div>
              </label>
            </div>
          </div>

          {/* Live Output */}
          <div className="lg:col-span-5 bg-[#141126] border border-amber-400/50 p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-center gap-2">
              <ElementBadge element={calcAttacker} size="sm" showThai />
              <Swords className="w-4 h-4 text-amber-300" />
              <ElementBadge element={calcDefender} size="sm" showThai />
            </div>

            <div className="text-center space-y-1">
              <div
                className={`text-xs font-mono font-bold ${
                  calcResult.mid.matchup.multiplier >= 2
                    ? 'text-fuchsia-300'
                    : calcResult.mid.matchup.multiplier >= 1.5
                      ? 'text-emerald-300'
                      : calcResult.mid.matchup.multiplier === 1.2
                        ? 'text-amber-300'
                        : calcResult.mid.matchup.multiplier < 1
                          ? 'text-rose-300'
                          : 'text-slate-300'
                }`}
              >
                {calcResult.mid.matchup.labelTh}
                {calcResult.mid.matchup.ignoreDefBonusPct > 0 && ' · ข้าม DEF 20%'}
              </div>
              <div
                className="text-2xl sm:text-3xl font-bold text-amber-300 tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {calcResult.mid.damage.toLocaleString()} DMG
              </div>
              <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                ช่วง Variance (±6%): {calcResult.low.damage.toLocaleString()} – {calcResult.high.damage.toLocaleString()}
              </div>
            </div>

            <div className="bg-black/40 border border-white/10 p-2 text-[10px] font-mono text-slate-300 space-y-0.5 tabular-nums">
              <div>
                • Base: ({calcAtk} × {calcSkillPct}% − {Math.round(calcResult.mid.effectiveDef)} DEF) ={' '}
                <strong className="text-white">{Math.round(calcResult.mid.rawBaseBeforeMult).toLocaleString()}</strong>
              </div>
              <div>
                • ตัวคูณธาตุ: <strong className="text-cyan-300">×{calcResult.mid.matchup.multiplier}</strong> · Crit:{' '}
                <strong className="text-amber-300">×{calcCrit ? (calcCritDmg / 100).toFixed(2) : '1.00'}</strong>
              </div>
              {calcResult.mid.matchup.ignoreDefBonusPct > 0 && (
                <div className="text-fuchsia-300">
                  • โบนัสพลังจิต: เจาะเกราะ {calcDef} → {Math.round(calcResult.mid.effectiveDef)} DEF (-20%)
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Formula Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="bg-[#111629] border border-white/10 p-2.5 space-y-1 text-slate-300">
            <div className="text-[10px] font-mono font-bold text-cyan-300 inline-flex items-center gap-1">
              <Info className="w-3.5 h-3.5" /> Element_Multiplier (ตัวคูณธาตุ)
            </div>
            <div>• ตรงข้าม (แสง ↔ เงา): <strong className="text-fuchsia-300">×2.0</strong> (ดาเมจสองเท่าใส่กันและกัน)</div>
            <div>• ชนะทาง (Strong): <strong className="text-emerald-300">×1.5</strong> (+50% Damage)</div>
            <div>• ธาตุเดียวกัน (Same Element / STAB): <strong className="text-amber-300">×1.2</strong> (+20% Damage)</div>
            <div>• ปกติ (Neutral): <strong className="text-slate-200">×1.0</strong></div>
            <div>• แพ้ทาง (Weak): <strong className="text-rose-300">×0.75</strong> (-25% Damage)</div>
          </div>
          <div className="bg-[#1A1024] border border-fuchsia-500/35 p-2.5 space-y-1 text-slate-300">
            <div className="text-[10px] font-mono font-bold text-fuchsia-300 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> โบนัสพิเศษ &amp; คริติคอล
            </div>
            <div>• <strong>พลังจิต (Psychic):</strong> ข้ามพลังป้องกัน <strong>20% (Ignore 20% DEF)</strong> และชนะทางเงา ×1.5</div>
            <div>• <strong>คริติคอล (Crit):</strong> ดาเมจ ×1.5 (หรือตามค่า Crit DMG ของไรเดอร์)</div>
            <div>• <strong>Variance:</strong> สุ่มแกว่ง ±6% (0.94 ~ 1.06) เพื่อให้การต่อสู้สมจริง</div>
            <div>• <strong>ขั้นต่ำ (Chip Damage):</strong> กันดาเมจเป็น 0 ต่อบอส DEF สูงด้วยขั้นต่ำ 15% ของ ATK×Skill%</div>
          </div>
        </div>
      </section>

      {/* Full 8×8 Matchup Matrix */}
      <section className="bg-[#0B0E1A] pixel-frame p-3.5 space-y-2.5 overflow-hidden">
        <div className="text-xs font-mono font-bold text-cyan-300 uppercase flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" />
          <span>ตารางเทียบครบ 8×8 ธาตุ (แถว = ผู้โจมตี · คอลัมน์ = เป้าหมาย)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-center font-mono text-[10px] tabular-nums">
            <thead>
              <tr>
                <th className="p-1.5 bg-[#12172B] border border-white/10 text-slate-400">
                  ATK ↓ / DEF →
                </th>
                {ELEMENTS.map((def) => (
                  <th key={def} className="p-1.5 bg-[#12172B] border border-white/10">
                    <div className="flex flex-col items-center gap-0.5">
                      <ElementIcon element={def} size={22} />
                      <span className={ELEMENT_META[def].textClass}>{ELEMENT_META[def].shortTh}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ELEMENTS.map((atk) => (
                <tr key={atk}>
                  <td className="p-1.5 bg-[#12172B] border border-white/10">
                    <div className="flex items-center gap-1.5 justify-start pl-1">
                      <ElementIcon element={atk} size={20} />
                      <span className={`font-bold ${ELEMENT_META[atk].textClass}`}>
                        {ELEMENT_META[atk].shortTh}
                      </span>
                    </div>
                  </td>
                  {ELEMENTS.map((def) => {
                    const m = getElementalMatchup(atk, def);
                    const cellClass =
                      m.multiplier >= 2
                        ? 'bg-fuchsia-900/60 text-fuchsia-200 font-bold'
                        : m.multiplier >= 1.5
                          ? 'bg-emerald-900/55 text-emerald-200 font-bold'
                          : m.multiplier === 1.2
                            ? 'bg-amber-900/40 text-amber-200'
                            : m.multiplier < 1
                              ? 'bg-rose-950/60 text-rose-300'
                              : 'bg-[#090C16] text-slate-500';
                    return (
                      <td
                        key={def}
                        title={`${ELEMENT_META[atk].labelTh} → ${ELEMENT_META[def].labelTh}: ${m.labelTh}`}
                        className={`p-1.5 border border-white/10 ${cellClass}`}
                      >
                        ×{m.multiplier.toFixed(m.multiplier === 0.75 ? 2 : 1)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

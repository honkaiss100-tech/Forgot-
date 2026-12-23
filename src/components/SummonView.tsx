import React, { useEffect, useState } from 'react';
import { History, Lock, ShieldCheck, Sparkles, Ticket, X } from 'lucide-react';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { MYTHIC_EVENT_ASSETS } from '../data/mythicEventData';
import { isWishBannerLocked, MYTHIC_EVENT_DISABLED } from '../data/contentLocks';
import {
  CharacterDefinition,
  PlayerSaveState,
  Rarity,
  TutorialStep,
  WishBannerId,
} from '../types/game';
import {
  DEFAULT_GACHA_RATES,
  RARITY_COLORS,
  WISH_BANNERS,
  WishResultItem,
} from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';
import { ItemIcon } from './ItemIcon';
import { ElementIcon } from './ElementBadge';
import { PixelSprite } from './PixelSprite';
import { SummonCutscene, SummonPhase } from './SummonCutscene';

interface SummonViewProps {
  save: PlayerSaveState;
  initialBannerId?: WishBannerId;
  tutorialStep?: TutorialStep;
  onSummon: (count: 1 | 10, bannerId: WishBannerId) => WishResultItem[] | null;
  onExchangeStarglitter: () => void;
  onGoToTeam?: () => void;
}

const STAR_LABEL: Record<Rarity, string> = {
  SECRET: '★★★★★★',
  UR: '★★★★★',
  SSR: '★★★★',
  SR: '★★★★',
  R: '★★★',
};

export const SummonView: React.FC<SummonViewProps> = ({
  save,
  initialBannerId = MYTHIC_EVENT_DISABLED ? 'EVENT_1' : 'MYTHIC',
  tutorialStep,
  onSummon,
  onExchangeStarglitter,
  onGoToTeam,
}) => {
  const isTutorialSummon = tutorialStep === 'NEED_SUMMON';
  const resolveSafeBanner = (id: WishBannerId): WishBannerId =>
    isTutorialSummon ? 'STANDARD' : isWishBannerLocked(id) ? 'EVENT_1' : id;

  const [bannerId, setBannerId] = useState<WishBannerId>(() => resolveSafeBanner(initialBannerId));
  const [lastResults, setLastResults] = useState<WishResultItem[] | null>(null);
  const [cutscenePhase, setCutscenePhase] = useState<SummonPhase | null>(null);
  const [lastPullCount, setLastPullCount] = useState<1 | 10>(10);
  const [pullSequence, setPullSequence] = useState<number>(0);

  useEffect(() => {
    setBannerId(resolveSafeBanner(initialBannerId));
  }, [initialBannerId, isTutorialSummon]);

  const banner = WISH_BANNERS[bannerId] || WISH_BANNERS.EVENT_1;
  const isEventBanner = banner.type === 'EVENT';
  const isMythicBanner = bannerId === 'MYTHIC';
  const mythicTickets = MYTHIC_EVENT_DISABLED ? 0 : save.mythicEvent?.summonTickets || 0;

  const featuredUrChars: CharacterDefinition[] = (
    banner.featuredUrIds?.length
      ? banner.featuredUrIds
      : banner.featuredUrId
        ? [banner.featuredUrId]
        : []
  )
    .map((id) => CHARACTER_MAP[id])
    .filter((c): c is CharacterDefinition => Boolean(c));

  const featuredChar: CharacterDefinition =
    featuredUrChars[0] ||
    (banner.featuredUrId ? CHARACTER_MAP[banner.featuredUrId] : undefined) ||
    CHARACTER_MAP['PR-001'] ||
    CHARACTERS[0];

  const featured4Chars: CharacterDefinition[] = (banner.featured4Ids || [])
    .map((id) => CHARACTER_MAP[id])
    .filter((c): c is CharacterDefinition => Boolean(c));

  const pity5 = isEventBanner ? save.eventPity5 : save.standardPity5;
  const pity4 = isEventBanner ? save.eventPity4 : save.standardPity4;
  const isSoftPity5 = pity5 >= 74;

  const canPull = (count: 1 | 10) => {
    if (isWishBannerLocked(bannerId)) return false;
    const cost = count === 1 ? 160 : 1600;
    if (isMythicBanner && mythicTickets >= count) return true;
    return save.gems >= cost;
  };

  const handleWish = (count: 1 | 10) => {
    if (isTutorialSummon && count !== 10) return;
    if (!canPull(count)) return;
    const effectiveBannerId: WishBannerId = isTutorialSummon ? 'STANDARD' : bannerId;
    if (isWishBannerLocked(effectiveBannerId)) return;
    const pulled = onSummon(count, effectiveBannerId);
    if (!pulled) return;
    setLastPullCount(count);
    setLastResults(pulled);
    setPullSequence((seq) => seq + 1);
    setCutscenePhase('VORTEX');
  };

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const bannerOptions: Array<{
    id: WishBannerId;
    title: string;
    tag: string;
    char: CharacterDefinition;
    badge?: string;
  }> = [
    {
      id: 'MYTHIC',
      title: 'My-th & Reiwa',
      tag: 'อีเวนต์พิเศษ',
      char: CHARACTER_MAP['PR-M01'] || featuredChar,
      badge: 'EVENT',
    },
    {
      id: 'EVENT_1',
      title: 'Kuuga',
      tag: 'Rate-Up I',
      char: CHARACTER_MAP['PR-001'] || CHARACTERS[0],
    },
    {
      id: 'EVENT_2',
      title: 'Agito',
      tag: 'Rate-Up II',
      char: CHARACTER_MAP['PR-002'] || CHARACTERS[1],
    },
    {
      id: 'STANDARD',
      title: 'อธิษฐานถาวร',
      tag: 'Standard',
      char: CHARACTER_MAP['PR-006'] || CHARACTERS[2],
    },
  ];

  return (
    <div className="summon-root h-full flex flex-col justify-between gap-2 sm:gap-3.5 min-h-0">
      {/* Main Horizontal Genshin Wish Layout: Left Banner Rail + Center Showcase */}
      <div className="flex-1 min-h-0 flex flex-row gap-2 sm:gap-3.5 items-stretch">
        {/* LEFT RAIL: Genshin-Style Vertical Banner Cards */}
        <nav
          aria-label="Wish Banners"
          className="summon-banner-rail flex flex-col gap-1.5 sm:gap-2 overflow-y-auto w-36 sm:w-44 lg:w-48 shrink-0 no-scrollbar py-0.5"
        >
          {bannerOptions.map((opt) => {
            const active = bannerId === opt.id;
            const lockedByContent = isWishBannerLocked(opt.id);
            const lockedByTutorial = isTutorialSummon && opt.id !== 'STANDARD';
            const isLockedBanner = lockedByContent || lockedByTutorial;
            return (
              <button
                key={opt.id}
                disabled={isLockedBanner}
                onClick={() => {
                  if (isLockedBanner) return;
                  soundFx.tap();
                  setBannerId(opt.id);
                }}
                title={lockedByContent ? 'ตู้กาชาอีเวนต์ & ยุคเรวะ ปิดให้บริการชั่วคราว' : undefined}
                className={`summon-banner-btn relative shrink-0 w-full px-2.5 py-2 flex items-center gap-2.5 text-left transition-all border-2 ${
                  isLockedBanner
                    ? 'bg-[#0B0F1E]/70 text-slate-500 border-white/10 opacity-45 cursor-not-allowed'
                    : active
                      ? 'bg-[#EDE5D4] text-[#222634] border-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.35)] translate-x-1 cursor-pointer'
                      : 'bg-[#10162B]/80 hover:bg-[#192242]/90 text-slate-200 border-white/15 hover:border-amber-300/50 cursor-pointer'
                }`}
              >
                <div
                  className={`summon-banner-thumb w-10 h-10 shrink-0 flex items-center justify-center border ${
                    active ? 'bg-[#1B2238] border-amber-500/60' : 'bg-[#090D1A] border-white/10'
                  } ${lockedByContent ? 'grayscale' : ''}`}
                >
                  <PixelSprite character={opt.char} mode="FULL_BODY" anim="IDLE" size={34} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className={`text-[9.5px] sm:text-[10px] font-mono font-bold uppercase truncate ${lockedByContent ? 'text-rose-300/80' : active ? 'text-amber-700' : 'text-amber-300'}`}>
                      {lockedByContent ? 'ปิดชั่วคราว' : opt.tag}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold truncate">{opt.title}</div>
                </div>
                {lockedByContent ? (
                  <span className="px-1 py-0.5 bg-slate-800 border border-slate-600 text-slate-300 font-mono text-[8px] font-bold leading-none shrink-0 inline-flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" />
                    <span>LOCK</span>
                  </span>
                ) : lockedByTutorial ? (
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : isTutorialSummon && opt.id === 'STANDARD' ? (
                  <span className="px-1 py-0.5 bg-amber-400 text-[#090B14] font-mono text-[8px] font-bold leading-none shrink-0">
                    สอน
                  </span>
                ) : opt.badge ? (
                  <span className="px-1 py-0.5 bg-rose-600 text-white font-mono text-[8px] sm:text-[8.5px] font-bold leading-none shrink-0">
                    {opt.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* CENTER WISH STAGE: Celestial Card Backdrop */}
        <section className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto pr-0.5">
          {/* Tutorial Prompt when player has 0 heroes */}
          {isTutorialSummon && (
            <div className="bg-gradient-to-r from-amber-950/95 via-[#1E1A3B]/95 to-amber-950/95 border-2 border-amber-400 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-[0_0_24px_rgba(251,191,36,0.28)]">
              <div className="space-y-0.5">
                <div
                  className="text-xs sm:text-sm font-bold text-amber-300 tracking-wide"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  TUTORIAL 1/2 · ตู้อธิษฐานถาวร (STANDARD)
                </div>
                <p className="text-xs text-slate-200">
                  กด <strong className="text-white">อธิษฐาน ×10</strong> ที่ตู้ Standard นี้ —{' '}
                  <strong className="text-amber-300">การันตีตัวละคร SSR สาย DPS อย่างน้อย 1 ตัว!</strong>
                </p>
              </div>
              <button
                disabled={!canPull(10)}
                onClick={() => handleWish(10)}
                className="min-h-[40px] px-4 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#090A0F] font-bold text-xs pixel-btn cursor-pointer whitespace-nowrap animate-pulse"
              >
                อธิษฐาน ×10 เลย (1,600 GEM)
              </button>
            </div>
          )}

          {/* Main Celestial Banner Showcase */}
          <div className="summon-stage-card relative flex-1 min-h-[180px] sm:min-h-[240px] border-2 border-[#D9B675]/55 bg-[radial-gradient(ellipse_at_70%_35%,rgba(56,189,248,0.16),rgba(13,18,38,0.88)_58%,rgba(8,11,22,0.94)_100%)] backdrop-blur-md p-2.5 sm:p-4 lg:p-6 flex flex-col justify-between gap-2 sm:gap-3 overflow-y-auto overflow-x-hidden shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
            {isMythicBanner && (
              <img
                src={MYTHIC_EVENT_ASSETS.gachaBanner}
                alt="My-th & Reiwa Event Wish Banner"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover object-[50%_20%] opacity-22 mix-blend-lighten"
              />
            )}

            {/* Banner Header Ribbon */}
            <div className="summon-stage-ribbon relative z-10 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 shrink-0">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="summon-ribbon-tag px-2.5 py-1 bg-[#4C5BD4] text-white text-xs font-bold border border-white/25 whitespace-nowrap">
                  {isMythicBanner
                    ? 'กิจกรรมอธิษฐาน · MY-TH & REIWA'
                    : isEventBanner
                      ? 'กิจกรรมอธิษฐาน · RATE-UP'
                      : 'อธิษฐานถาวร'}
                </span>
                {isMythicBanner && mythicTickets > 0 && (
                  <span className="summon-ribbon-tag px-2.5 py-1 bg-[#0B0D18]/90 border border-pink-400/70 text-xs font-mono font-bold text-pink-300 inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Ticket className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                    <span>{mythicTickets} ตั๋วอีเวนต์</span>
                  </span>
                )}
              </div>

              {/* Compact Pity Status Bar */}
              <div className="summon-pity-bar flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] font-mono tabular-nums shrink-0">
                <span className="summon-pity-chip bg-[#090D1A]/85 border border-white/15 px-2.5 py-1 text-slate-200 whitespace-nowrap">
                  5★ PITY:{' '}
                  <strong className={isSoftPity5 ? 'text-amber-300' : 'text-rose-300'}>
                    {pity5}/90
                  </strong>
                </span>
                <span className="summon-pity-chip bg-[#090D1A]/85 border border-white/15 px-2.5 py-1 text-slate-200 whitespace-nowrap">
                  4★ PITY: <strong className="text-violet-300">{pity4}/10</strong>
                </span>
                {isEventBanner && (
                  <span
                    className={`summon-pity-chip border px-2.5 py-1 font-bold inline-flex items-center gap-1 whitespace-nowrap ${
                      save.eventGuaranteed5
                        ? 'bg-emerald-950/80 border-emerald-400/70 text-emerald-300'
                        : 'bg-[#090D1A]/85 border-amber-400/45 text-amber-300'
                    }`}
                  >
                    {save.eventGuaranteed5 && <ShieldCheck className="w-3 h-3" />}
                    <span>{save.eventGuaranteed5 ? 'GUARANTEED 5★' : '50/50'}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Banner Body: Left Lore & Rules + Right Hero Artwork */}
            <div className="summon-stage-body relative z-10 grid grid-cols-12 gap-2.5 sm:gap-4 items-center my-auto py-0.5 sm:py-1">
              <div className="col-span-6 md:col-span-5 space-y-1.5 sm:space-y-2.5 min-w-0">
                <div className="summon-stage-subtitle text-[10.5px] sm:text-xs text-amber-300 font-semibold tracking-wide">
                  {banner.subtitle}
                </div>
                <h1
                  className="summon-stage-title text-lg sm:text-2xl lg:text-3xl font-bold text-[#F8F3E6] leading-tight drop-shadow-[0_3px_0_#090C14]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {banner.title.toUpperCase()}
                </h1>

                <div className="summon-lore-box bg-[#0B1022]/85 border-l-4 border-[#6366F1] px-3.5 py-2.5 text-xs text-slate-200 leading-relaxed space-y-1">
                  {isMythicBanner ? (
                    <>
                      <p>
                        พบกับ <strong className="text-amber-300">RID, Mao (MY-TH)</strong> และ{' '}
                        <strong className="text-cyan-300">7 ไรเดอร์ยุคเรวะ</strong> (Zero-One, Saber, Revi, Geats, Gotchard, Gavv, My-th)
                      </p>
                      <p className="text-amber-200/90">
                        สุ่มทุกครั้งรับ <strong>+20 Mythic Tokens</strong> สำหรับร้านค้ากิจกรรมทันที!
                      </p>
                    </>
                  ) : isEventBanner ? (
                    <p>
                      ตู้ Event การันตีตัวละครระดับ <strong className="text-amber-300">5★ (UR)</strong>{' '}
                      ภายใน 90 โรล พร้อมระบบ 50/50 และ Soft Pity ตั้งแต่โรลที่ 74+
                    </p>
                  ) : (
                    <p>
                      ตู้อธิษฐานถาวร รวม Kamen Rider พื้นฐานทั้งหมด การันตี 5★ ภายใน 90 โรล และ 4★ ทุก 10 โรล
                    </p>
                  )}
                </div>

                {/* Featured 4★ Badges */}
                {isEventBanner && featured4Chars.length > 0 && (
                  <div className="summon-rateup-block space-y-1.5">
                    <div className="summon-rateup-label text-[11px] text-violet-300 font-semibold">
                      ★★★★ Rate-Up ประจำตู้:
                    </div>
                    <div className="summon-rateup-list flex flex-wrap gap-1.5">
                      {featured4Chars.map((c) => (
                        <div
                          key={c.id}
                          className={`summon-rateup-chip flex items-center gap-1.5 px-2 py-1 text-[11px] border ${
                            c.isLimited
                              ? 'bg-[#1B142E]/90 border-teal-400/70'
                              : 'bg-[#12182C]/90 border-violet-400/45'
                          }`}
                        >
                          <span className="summon-rateup-sprite inline-flex shrink-0">
                            <PixelSprite character={c} mode="FULL_BODY" anim="IDLE" size={24} />
                          </span>
                          <span className="font-bold text-[#F1EDE4]">{c.name}</span>
                          <span className={`font-mono text-[10px] ${RARITY_COLORS[c.rarity].text}`}>
                            {c.rarity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Showcase: Hero Pixel Figures */}
              <div className="col-span-6 md:col-span-7 flex flex-col items-center justify-center min-w-0">
                {isMythicBanner && featuredUrChars.length > 1 ? (
                  <div className="summon-ur-grid grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 w-full">
                    {featuredUrChars.map((ur) => (
                      <div
                        key={ur.id}
                        className="summon-ur-card bg-[#0D1328]/85 border border-amber-400/55 p-2.5 flex flex-col items-center text-center shadow-lg"
                      >
                        <PixelSprite
                          character={ur}
                          mode="FULL_BODY"
                          anim="VICTORY"
                          size={76}
                          customImageUrl={save.heroes[ur.id]?.customFullBodyImage}
                        />
                        <span className="summon-ur-name text-[10.5px] sm:text-xs font-bold text-amber-200 truncate w-full mt-0.5 sm:mt-1">
                          {ur.name}
                        </span>
                        <span className="summon-ur-meta text-[9px] sm:text-[10px] font-mono text-rose-300 truncate w-full inline-flex items-center justify-center gap-1">
                          ★★★★★ <ElementIcon element={ur.element} size={12} /> {ur.element}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative flex flex-col items-center justify-center py-1 sm:py-2">
                    <div
                      className="pointer-events-none absolute w-36 h-36 sm:w-48 sm:h-48 rounded-full opacity-45 blur-2xl"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(250,204,21,0.55) 0%, rgba(56,189,248,0.2) 55%, transparent 75%)',
                      }}
                    />
                    <span className="summon-featured-sprite inline-flex">
                      <PixelSprite
                        character={featuredChar}
                        mode="FULL_BODY"
                        anim="VICTORY"
                        size={168}
                        customImageUrl={save.heroes[featuredChar.id]?.customFullBodyImage}
                      />
                    </span>
                    <div className="summon-featured-badge mt-1 px-2.5 sm:px-3 py-0.5 sm:py-1 bg-[#090D1A]/85 border border-amber-400/60 text-center">
                      <span className="text-xs sm:text-sm font-bold text-amber-200">{featuredChar.name}</span>
                      <span className="ml-1.5 sm:ml-2 text-[10.5px] sm:text-xs font-mono text-amber-400">
                        {STAR_LABEL[featuredChar.rarity]}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Banner Footer Hint */}
            <div className="summon-stage-footer relative z-10 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-slate-300 shrink-0">
              <span>ทุกการอธิษฐาน ×10 การันตีตัวละครระดับ 4★ (SR/SSR) ขึ้นไปอย่างน้อย 1 ตัว</span>
              {tutorialStep === 'NEED_TEAM' && onGoToTeam && (
                <button
                  onClick={() => {
                    soundFx.tap();
                    onGoToTeam();
                  }}
                  className="min-h-[32px] px-3 bg-emerald-500 hover:bg-emerald-400 text-[#090A0F] font-bold text-xs pixel-btn cursor-pointer"
                >
                  ไปจัดทีม (TEAM) →
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM GENSHIN WISH ACTION BAR */}
      <footer className="summon-footer shrink-0 flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-0.5 sm:pt-1">
        {/* Left: Shop / Details / History / Last Results */}
        <div className="summon-utility-row flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            disabled={isTutorialSummon || save.starglitter < 5}
            onClick={() => {
              if (isTutorialSummon) return;
              soundFx.buff();
              onExchangeStarglitter();
            }}
            title="Masterless Starglitter: แลก 5 ✦ เป็น 160 Gems"
            className="summon-utility-btn min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-3 bg-[#EDE5D4] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-[#222634] font-bold text-[11px] sm:text-xs pixel-btn cursor-pointer"
          >
            ร้านค้า · ✦ {save.starglitter} {save.starglitter >= 5 ? '(5✦→160)' : ''}
          </button>

          <button
            disabled={isTutorialSummon}
            onClick={() => {
              if (isTutorialSummon) return;
              soundFx.tap();
              setShowDetailsModal(true);
            }}
            className="summon-utility-btn min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-3 bg-[#EDE5D4] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-[#222634] font-bold text-[11px] sm:text-xs pixel-btn cursor-pointer"
          >
            รายละเอียด &amp; เรทสุ่ม
          </button>

          <button
            disabled={isTutorialSummon}
            onClick={() => {
              if (isTutorialSummon) return;
              soundFx.tap();
              setShowHistoryModal(true);
            }}
            className="summon-utility-btn min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-3 bg-[#EDE5D4] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-[#222634] font-bold text-[11px] sm:text-xs pixel-btn inline-flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>ประวัติ ({save.summonHistory.length})</span>
          </button>

          {lastResults && cutscenePhase === null && !isTutorialSummon && (
            <button
              onClick={() => {
                soundFx.tap();
                setCutscenePhase('RESULT');
              }}
              className="summon-utility-btn min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-3 bg-[#1B2340] hover:bg-[#253056] text-amber-300 font-bold text-[11px] sm:text-xs pixel-btn cursor-pointer"
            >
              ผลสุ่มล่าสุด ({lastResults.length})
            </button>
          )}
        </div>

        {/* Right: Genshin Cream-Gold Wish x1 & Wish x10 */}
        <div className="flex items-center gap-2 sm:gap-2.5 ml-auto shrink-0">
          <button
            disabled={isTutorialSummon || !canPull(1)}
            onClick={() => handleWish(1)}
            className="summon-wish-btn min-h-[38px] sm:min-h-[44px] min-w-[116px] sm:min-w-[144px] px-3 sm:px-4 py-1 bg-[#EDE5D4] hover:bg-white disabled:opacity-35 disabled:cursor-not-allowed text-[#222634] pixel-btn flex flex-col items-center justify-center cursor-pointer"
          >
            <span className="text-[11px] sm:text-sm font-bold leading-tight inline-flex items-center gap-1">
              {isTutorialSummon && <Lock className="w-3 h-3" />}
              <span>อธิษฐาน ×1</span>
            </span>
            <span className="text-[10px] sm:text-[11px] font-mono font-bold text-sky-700 tabular-nums inline-flex items-center gap-1">
              <ItemIcon id={isMythicBanner && mythicTickets >= 1 ? 'summonTicket' : 'gem'} size={15} />
              <span>{isMythicBanner && mythicTickets >= 1 ? '× 1 ตั๋ว' : '× 160 GEM'}</span>
            </span>
          </button>

          <button
            disabled={!canPull(10)}
            onClick={() => handleWish(10)}
            className={`summon-wish-btn min-h-[38px] sm:min-h-[44px] min-w-[130px] sm:min-w-[162px] px-3 sm:px-4 py-1 bg-gradient-to-b from-[#FFF6D6] via-[#F6DF9B] to-[#E6C265] hover:brightness-105 disabled:opacity-45 text-[#1F2330] pixel-btn flex flex-col items-center justify-center cursor-pointer ${
              isTutorialSummon ? 'ring-4 ring-yellow-200 animate-pulse shadow-[0_0_24px_rgba(250,204,21,0.55)]' : ''
            }`}
          >
            <span className="text-[11px] sm:text-sm font-black leading-tight inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>อธิษฐาน ×10</span>
            </span>
            <span className="text-[10px] sm:text-[11px] font-mono font-bold text-amber-900 tabular-nums inline-flex items-center gap-1">
              <ItemIcon id={isMythicBanner && mythicTickets >= 10 ? 'summonTicket' : 'gem'} size={15} />
              <span>{isMythicBanner && mythicTickets >= 10 ? '× 10 ตั๋ว' : '× 1,600 GEM'}</span>
            </span>
          </button>
        </div>
      </footer>

      {/* DETAILS & DROP RATES MODAL */}
      {showDetailsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5">
          <div className="compact-modal-body w-full max-w-2xl bg-[#111626] pixel-frame-gold p-4 sm:p-6 space-y-3 sm:space-y-4 max-h-[94dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/15 pb-2.5 sm:pb-3">
              <h2 className="text-sm sm:text-base font-bold text-amber-300 inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>รายละเอียด &amp; อัตราการันตีกาชา</span>
              </h2>
              <button
                onClick={() => {
                  soundFx.tap();
                  setShowDetailsModal(false);
                }}
                className="w-8 h-8 bg-rose-700 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                aria-label="ปิดรายละเอียด"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="text-xs text-slate-200 space-y-2 bg-[#0B0E1A] border border-white/10 p-3.5 leading-relaxed">
              <li>• <strong className="text-amber-300">5★ (UR):</strong> โอกาสฐาน 0.6% · <strong>Soft Pity โรล 74+</strong> (+6%/ครั้ง) · การันตี <strong>90 โรล</strong></li>
              <li>• <strong className="text-emerald-300">ระบบ 50/50:</strong> ตู้ Event ลุ้นตัวหน้าตู้ 50% หากหลุดเรต ตัว UR ถัดไป<strong>การันตีหน้าตู้ 100%</strong> (Pity นับร่วมกันทุกตู้ Event)</li>
              <li>• <strong className="text-violet-300">4★ (SSR/SR):</strong> รวม 5.1% · การันตีทุก <strong>10 โรล</strong> พร้อม 50/50 หน้าตู้</li>
              {!MYTHIC_EVENT_DISABLED && (
                <li>• <strong className="text-pink-300">My-th &amp; Reiwa Event:</strong> ใช้ Event Ticket สุ่มฟรีได้ + สุ่มทุกครั้งรับ <strong>+20 Tokens</strong> สำหรับร้านค้ากิจกรรม</li>
              )}
              <li>• <strong className="text-sky-300">Starglitter (✦):</strong> สุ่มได้ SR+ รับ ✦ ไปแลก Gem เพิ่มได้</li>
            </ul>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {(['UR', 'SSR', 'SR', 'R'] as const).map((rarity) => (
                <div key={rarity} className="flex items-center justify-between bg-[#0B0E1A] border border-white/10 px-3 py-2">
                  <span className={`font-mono font-bold ${RARITY_COLORS[rarity].text}`}>{rarity}</span>
                  <span className="font-mono tabular-nums text-[#F1EDE4] font-bold">
                    {DEFAULT_GACHA_RATES[rarity]}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WISH HISTORY MODAL */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5">
          <div className="compact-modal-body w-full max-w-3xl bg-[#111626] border-2 border-[#D9B675] p-4 sm:p-6 space-y-2.5 sm:space-y-3 max-h-[94dvh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/15 pb-3 shrink-0">
              <h2 className="text-sm sm:text-base font-bold text-amber-300 inline-flex items-center gap-2">
                <History className="w-4 h-4" />
                <span>ประวัติการอธิษฐาน ({save.summonHistory.length} รายการ)</span>
              </h2>
              <button
                onClick={() => {
                  soundFx.tap();
                  setShowHistoryModal(false);
                }}
                className="w-8 h-8 bg-rose-700 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                aria-label="ปิดประวัติ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {save.summonHistory.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center">ยังไม่มีประวัติการอธิษฐาน</div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/10 text-xs pr-1">
                {save.summonHistory.slice(0, 60).map((entry) => (
                  <div key={entry.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className={`font-mono font-bold mr-2 ${RARITY_COLORS[entry.rarity].text}`}>
                        [{entry.rarity}]
                      </span>
                      <span className="text-[#F1EDE4] font-medium">{entry.charName}</span>
                      <span className="text-slate-400 ml-2">· {entry.bannerName}</span>
                      {entry.pityOutcome && entry.pityOutcome !== 'STANDARD' && (
                        <span
                          className={`ml-2 text-[10px] font-mono px-1.5 py-0.5 border ${
                            entry.pityOutcome === 'LOST_50_50'
                              ? 'border-rose-500/60 text-rose-300'
                              : 'border-emerald-500/60 text-emerald-300'
                          }`}
                        >
                          {entry.pityOutcome === 'GUARANTEED'
                            ? 'GUARANTEED'
                            : entry.pityOutcome === 'WON_50_50'
                              ? 'WON 50/50'
                              : '50/50 LOST'}
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-slate-400">
                      {entry.isNew ? 'NEW UNLOCK' : `Dup (+${entry.shardsGained} Shards)`}
                      {entry.starglitterGained ? ` · +${entry.starglitterGained}✦` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* NEW 6-STAGE CINEMATIC SUMMON CUTSCENE */}
      {cutscenePhase && lastResults && (
        <SummonCutscene
          key={`summon-seq-${pullSequence}`}
          results={lastResults}
          save={save}
          initialPhase={cutscenePhase}
          canWishAgain={canPull(lastPullCount)}
          wishAgainUseTicket={isMythicBanner && mythicTickets >= lastPullCount}
          wishAgainCostLabel={
            isMythicBanner && mythicTickets >= lastPullCount
              ? `×${lastPullCount}`
              : lastPullCount === 1
                ? '160'
                : '1,600'
          }
          tutorialStep={tutorialStep}
          onWishAgain={() => handleWish(lastPullCount)}
          onGoToTeam={onGoToTeam}
          onClose={() => setCutscenePhase(null)}
        />
      )}
    </div>
  );
};

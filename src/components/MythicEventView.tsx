import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Flame,
  ShoppingBag,
  Sparkles,
  Swords,
  Ticket,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  MYTHIC_EVENT_ASSETS,
  MYTHIC_EVENT_STAGES,
  MYTHIC_MISSIONS,
  MYTHIC_SHOP_ITEMS,
  MythicEventStage,
} from '../data/mythicEventData';
import { MYTHIC_EVENT_DISABLED } from '../data/contentLocks';
import { PlayerSaveState } from '../types/game';
import { DEFAULT_SOUND_SETTINGS, getMainThemeBgmUrl, normalizeSoundSettings, soundFx } from '../utils/soundFx';

interface MythicEventViewProps {
  save: PlayerSaveState;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onClose: () => void;
  onStartEventBattle: (stage: MythicEventStage) => void;
  onGoToEventSummon: () => void;
}

type EventTab = 'STAGES' | 'SHOP' | 'MISSIONS';

export const MythicEventView: React.FC<MythicEventViewProps> = ({
  save,
  onUpdateSave,
  onClose,
  onStartEventBattle,
  onGoToEventSummon,
}) => {
  const [activeTab, setActiveTab] = useState<EventTab>('STAGES');
  const [selectedStage, setSelectedStage] = useState<MythicEventStage>(MYTHIC_EVENT_STAGES[0]);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [isBgmMuted, setIsBgmMuted] = useState<boolean>(
    () => soundFx.getEffectiveVolume('bgm') <= 0.001
  );

  useEffect(() => {
    if (MYTHIC_EVENT_DISABLED) return;
    soundFx.playBgm('mythic-event', getMainThemeBgmUrl(), { baseGain: 0.52, fadeInMs: 650 });
    const unsub = soundFx.subscribeSettings(() => {
      setIsBgmMuted(soundFx.getEffectiveVolume('bgm') <= 0.001);
    });
    return () => {
      unsub();
      soundFx.releaseBgm('mythic-event', 460);
    };
  }, []);

  if (MYTHIC_EVENT_DISABLED) {
    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#111526] border-2 border-slate-500 p-6 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-600 text-slate-300 text-xs font-mono font-bold">
            <Clock className="w-3.5 h-3.5" />
            <span>EVENT CLOSED</span>
          </div>
          <h2 className="text-lg font-bold text-amber-200">
            กิจกรรมอีเวนต์ปิดให้บริการชั่วคราว
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            กิจกรรมพิเศษ ตัวละครอีเวนต์ และมาสค์ไรเดอร์ยุคเรวะถูกล็อกไว้ชั่วคราว กรุณาติดตามการเปิดให้บริการในอัปเดตถัดไป
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-6 bg-amber-400 hover:bg-amber-300 text-[#090A0F] font-bold text-xs cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    );
  }

  const handleToggleEventBgm = () => {
    const cur = soundFx.getSettings();
    const currentlyMuted = soundFx.getEffectiveVolume('bgm') <= 0.001;
    const nextSettings = normalizeSoundSettings(
      {
        ...cur,
        masterEnabled: currentlyMuted ? true : cur.masterEnabled,
        masterVolume:
          currentlyMuted && cur.masterVolume <= 0
            ? DEFAULT_SOUND_SETTINGS.masterVolume
            : cur.masterVolume,
        bgmVolume: currentlyMuted
          ? cur.bgmVolume && cur.bgmVolume > 0
            ? cur.bgmVolume
            : DEFAULT_SOUND_SETTINGS.bgmVolume
          : 0,
      },
      true
    );
    soundFx.applySettings(nextSettings);
    onUpdateSave((prev) => ({
      ...prev,
      soundEnabled: nextSettings.masterEnabled && nextSettings.masterVolume > 0,
      soundSettings: nextSettings,
    }));
    if (currentlyMuted) {
      soundFx.tap();
    }
  };

  const eventState = save.mythicEvent || {
    tokens: 300,
    summonTickets: 3,
    clearedStages: {},
    summonCount: 0,
    stepCounter: 0,
    pityCounter: 0,
    shopPurchases: {},
    claimedMissions: {},
  };

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 3000);
  };

  // ================= SHOP PURCHASE LOGIC =================
  const handleBuyShopItem = (item: typeof MYTHIC_SHOP_ITEMS[0]) => {
    if (eventState.tokens < item.costTokens) {
      soundFx.error();
      notify('Mythic Token ไม่เพียงพอ!');
      return;
    }
    const currentBought = eventState.shopPurchases[item.id] || 0;
    if (item.maxPurchases && currentBought >= item.maxPurchases) {
      soundFx.error();
      notify('ซื้อครบจำนวนจำกัดแล้ว!');
      return;
    }

    soundFx.upgrade();

    onUpdateSave((prev) => {
      const prevEv = prev.mythicEvent || eventState;
      const nextPurchases = { ...prevEv.shopPurchases, [item.id]: currentBought + 1 };
      let nextHeroes = { ...prev.heroes };
      let nextTickets = prevEv.summonTickets;
      let nextGems = prev.gems;
      let nextGold = prev.gold;
      let nextMaterials = { ...prev.materials };

      if (item.charId) {
        const cur = nextHeroes[item.charId] || {
          charId: item.charId,
          unlocked: false,
          level: 1,
          exp: 0,
          evolution: 0,
          skillLevel: 1,
          awakening: 0,
          shards: 0,
        };
        nextHeroes[item.charId] = {
          ...cur,
          unlocked: true,
          shards: cur.unlocked ? cur.shards + 50 : cur.shards,
        };
      } else if (item.category === 'TICKET') {
        nextTickets += 1;
      } else if (item.category === 'CATALYST') {
        nextMaterials.formCatalyst = (nextMaterials.formCatalyst || 0) + 1;
      } else if (item.id === 'shop-core-crystals') {
        nextMaterials.coreCrystal = (nextMaterials.coreCrystal || 0) + 5;
      } else if (item.id === 'shop-gold-pack') {
        nextGold += 100000;
      }

      return {
        ...prev,
        gold: nextGold,
        gems: nextGems,
        materials: nextMaterials,
        heroes: nextHeroes,
        mythicEvent: {
          ...prevEv,
          tokens: prevEv.tokens - item.costTokens,
          summonTickets: nextTickets,
          shopPurchases: nextPurchases,
        },
      };
    });

    notify(`แลกรับ ${item.name} สำเร็จ!`);
  };

  // ================= CLAIM MISSION LOGIC =================
  const handleClaimMission = (mis: typeof MYTHIC_MISSIONS[0]) => {
    if (eventState.claimedMissions[mis.id]) return;
    if (!mis.isCompleted(save)) {
      soundFx.error();
      notify('ยังไม่ผ่านเงื่อนไขภารกิจ!');
      return;
    }

    soundFx.upgrade();

    onUpdateSave((prev) => {
      const prevEv = prev.mythicEvent || eventState;
      return {
        ...prev,
        gems: prev.gems + mis.rewardGems,
        mythicEvent: {
          ...prevEv,
          tokens: prevEv.tokens + mis.rewardTokens,
          claimedMissions: {
            ...prevEv.claimedMissions,
            [mis.id]: true,
          },
        },
      };
    });

    notify(`รับ +${mis.rewardTokens} Tokens & +${mis.rewardGems} Gems สำเร็จ!`);
  };

  const handleClaimAllMissions = () => {
    const claimable = MYTHIC_MISSIONS.filter(
      (m) => m.isCompleted(save) && !eventState.claimedMissions[m.id]
    );
    if (claimable.length === 0) {
      notify('ไม่มีภารกิจที่รับได้ในขณะนี้');
      return;
    }

    soundFx.upgrade();
    let totalTokens = 0;
    let totalGems = 0;
    const newClaimed = { ...eventState.claimedMissions };

    claimable.forEach((m) => {
      totalTokens += m.rewardTokens;
      totalGems += m.rewardGems;
      newClaimed[m.id] = true;
    });

    onUpdateSave((prev) => {
      const prevEv = prev.mythicEvent || eventState;
      return {
        ...prev,
        gems: prev.gems + totalGems,
        mythicEvent: {
          ...prevEv,
          tokens: prevEv.tokens + totalTokens,
          claimedMissions: newClaimed,
        },
      };
    });

    notify(`รับทั้งหมด: +${totalTokens} Tokens & +${totalGems} Gems!`);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col overflow-hidden text-[#F1EDE4]"
      style={{
        backgroundColor: '#120916',
        backgroundImage: [
          'radial-gradient(ellipse at 25% 15%, rgba(225, 29, 72, 0.24), transparent 52%)',
          'radial-gradient(ellipse at 80% 80%, rgba(245, 158, 11, 0.16), transparent 50%)',
          'linear-gradient(165deg, #160B1A 0%, #0E0B1A 55%, #090A12 100%)',
        ].join(', '),
      }}
    >
      {/* Full-Width Genshin-Style Area Header */}
      <header className="mythic-header h-14 sm:h-15 px-3 sm:px-6 bg-[#0B0C16]/80 backdrop-blur-md border-b border-amber-400/25 flex items-center justify-between gap-3 shrink-0 pt-safe">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-rose-600 text-[#090A0F] border border-amber-200/80 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="text-amber-300 font-bold tracking-wider text-xs sm:text-base truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                仮面ライダーマイス · MY-TH EVENT
              </span>
              <span className="hidden sm:inline bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.5 uppercase tracking-wider">
                SPECIAL REALM
              </span>
            </div>
            <p className="hidden md:block text-[11px] text-slate-400 truncate">
              กิจกรรมพิเศษมาสค์ไรเดอร์ไมธ์ · 3 อสูรโบราณ · ร้านแลกรางวัล &amp; ภารกิจพิเศษ
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2.5 bg-[#090B14]/90 border border-amber-500/40 px-2.5 sm:px-3 py-1 text-xs font-mono font-bold tabular-nums">
            <div className="flex items-center gap-1 text-amber-300">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{(eventState.tokens || 0).toLocaleString()}</span>
              <span className="hidden sm:inline text-[10px] text-amber-200/70">TOKENS</span>
            </div>
            <div className="w-[1px] h-3.5 bg-slate-700" />
            <div className="flex items-center gap-1 text-pink-300">
              <Ticket className="w-3.5 h-3.5 text-pink-400" />
              <span>{eventState.summonTickets || 0}</span>
            </div>
            <div className="hidden sm:block w-[1px] h-3.5 bg-slate-700" />
            <div className="hidden sm:flex items-center gap-1 text-sky-300">
              <span>{save.gems.toLocaleString()} GEM</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleEventBgm}
            aria-label={isBgmMuted ? 'เปิดเพลงประกอบอีเวนต์' : 'ปิดเพลงประกอบอีเวนต์'}
            title={isBgmMuted ? 'เปิดเพลงอีเวนต์' : 'ปิดเพลงอีเวนต์'}
            className="w-9 h-9 bg-[#1A1F33] hover:bg-amber-500/25 text-amber-300 border border-amber-400/40 flex items-center justify-center cursor-pointer transition-colors"
          >
            {isBgmMuted ? (
              <VolumeX className="w-4 h-4 text-slate-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
          </button>

          <button
            onClick={() => {
              soundFx.tap();
              onClose();
            }}
            aria-label="กลับสู่สนามรบ"
            title="กลับสู่สนามรบ"
            className="w-9 h-9 bg-[#1A1F33] hover:bg-rose-600 text-slate-100 border border-white/25 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Feedback Alert */}
      {feedbackMsg && (
        <div className="bg-amber-500/20 border-b border-amber-400/40 text-amber-200 text-xs px-4 py-1.5 text-center font-bold shrink-0">
          {feedbackMsg}
        </div>
      )}

      {/* Full-Width Inner Container */}
      <div className="flex-1 min-h-0 flex flex-col w-full max-w-[1440px] mx-auto overflow-hidden">

        {/* Tab Navigation */}
        <div className="mythic-tabs bg-[#121528] border-b border-[#242A4A] px-4 py-1 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => {
              soundFx.tap();
              setActiveTab('STAGES');
            }}
            className={`mythic-tab-btn px-4 py-2 text-xs font-bold rounded flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'STAGES'
                ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                : 'text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>ภารกิจอสูรโบราณ (STAGES)</span>
          </button>

          <button
            onClick={() => {
              soundFx.tap();
              setActiveTab('SHOP');
            }}
            className={`mythic-tab-btn px-4 py-2 text-xs font-bold rounded flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'SHOP'
                ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                : 'text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>ร้านค้าอีเวนต์ (SHOP)</span>
          </button>

          <button
            onClick={() => {
              soundFx.tap();
              setActiveTab('MISSIONS');
            }}
            className={`mythic-tab-btn px-4 py-2 text-xs font-bold rounded flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'MISSIONS'
                ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                : 'text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>เป้าหมายกิจกรรม (MISSIONS)</span>
          </button>

          <button
            onClick={() => {
              soundFx.sparkle();
              onGoToEventSummon();
            }}
            className="mythic-tab-btn ml-auto px-4 py-2 text-xs font-black rounded flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:brightness-110 text-white shadow-[0_0_15px_rgba(236,72,153,0.45)] border border-amber-200/70"
          >
            <Sparkles className="w-3.5 h-3.5 text-yellow-200 animate-pulse" />
            <span>ไปสุ่มกาชาอีเวนต์ &amp; ยุคเรวะ (ที่เมนู SUMMON)</span>
            {(eventState.summonTickets || 0) > 0 && (
              <span className="px-1.5 py-0.5 bg-slate-950/90 text-amber-300 rounded font-mono text-[10px]">
                {eventState.summonTickets} ตั๋ว
              </span>
            )}
          </button>
        </div>

        {/* Content Body */}
        <div className="mythic-body p-3 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: STAGES & EVENT OVERVIEW */}
          {activeTab === 'STAGES' && (
            <div className="space-y-4">
              {/* Event Top Banner */}
              <div className="relative rounded-lg overflow-hidden border-2 border-amber-500/60 shadow-lg group">
                <img
                  src={MYTHIC_EVENT_ASSETS.eventBanner}
                  alt="Pixel Rider Special Event: Kamen Rider My-th"
                  className="mythic-banner-img w-full h-44 sm:h-56 object-cover object-[50%_24%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0C0E1B] via-[#0C0E1B]/45 to-transparent flex flex-col sm:flex-row items-start sm:items-end justify-end sm:justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 bg-black/75 backdrop-blur-xs px-2.5 py-1 rounded text-xs text-amber-300 border border-amber-500/40">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>เหลือเวลากิจกรรมอีก 13 วัน 18 ชม.</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white drop-shadow-md">
                      PIXEL RIDER: SPECIAL EVENT - MYTHIC RISING!
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-200 max-w-2xl drop-shadow">
                      ปะทะ 3 นักรบ 12 นักษัตร (ดัตต์ · ทีกุรุ · จาโอ) สะสม Mythic Tokens แลกของรางวัล และสุ่มตัวละคร My-th + 7 ไรเดอร์ยุคเรวะได้ที่เมนู SUMMON!
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      soundFx.sparkle();
                      onGoToEventSummon();
                    }}
                    className="shrink-0 px-4 py-2 bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:brightness-110 text-white font-black text-xs rounded border border-amber-200 shadow-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
                    <span>ไปตู้กาชาอีเวนต์ &amp; 7 ไรเดอร์เรวะ →</span>
                  </button>
                </div>
              </div>

              {/* Stages List & Selected Stage Card */}
              <div className="mythic-stages-grid grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Stage Selection */}
                <div className="mythic-stages-list lg:col-span-1 space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400" />
                    <span>ด่านต่อสู้กิจกรรม (4 ด่าน)</span>
                  </h3>

                  <div className="space-y-2">
                    {MYTHIC_EVENT_STAGES.map((stg) => {
                      const isSelected = selectedStage.id === stg.id;
                      const isCleared = !!eventState.clearedStages[stg.id];
                      return (
                        <button
                          key={stg.id}
                          onClick={() => {
                            soundFx.tap();
                            setSelectedStage(stg);
                          }}
                          className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? 'bg-amber-500/20 border-amber-400 shadow-md'
                              : 'bg-[#15192D] border-[#2A3154] hover:bg-[#1E233F]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`text-xs font-black px-2 py-1 rounded font-mono ${
                                stg.id === 'ev-stage-ex'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-500 text-slate-950'
                              }`}
                            >
                              {stg.stageNumber}
                            </span>
                            <div>
                              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                <span>{stg.name}</span>
                                {isCleared && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 inline" />
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400">{stg.thSubtitle}</div>
                            </div>
                          </div>
                          <ChevronRight className={`w-4 h-4 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Stage Detail & Battle Launcher */}
                <div className="mythic-stage-detail lg:col-span-2 bg-[#14182E] border border-[#2D365C] rounded-lg p-4 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 border-b border-[#252C4C] pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-amber-500 text-slate-950 font-black text-xs px-2 py-0.5 rounded font-mono">
                            {selectedStage.stageNumber}
                          </span>
                          <h4 className="text-base font-black text-white">{selectedStage.name}</h4>
                        </div>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          {selectedStage.description}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase">พลังที่แนะนำ</span>
                        <div className="text-sm font-black font-mono text-amber-300">
                          {selectedStage.recommendedPower.toLocaleString()} POW
                        </div>
                      </div>
                    </div>

                    {/* Boss Preview */}
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-[#0C0E1B] border border-[#232948] p-3 rounded flex items-center gap-3">
                        {selectedStage.id === 'ev-stage-ex' ? (
                          <div className="flex items-end -space-x-3 shrink-0 px-1">
                            {(['myth-frost-wolf', 'myth-aurum-lion', 'myth-crimson-specter'] as const).map((key) => (
                              <img
                                key={key}
                                src={MYTHIC_EVENT_ASSETS.monsters[key]}
                                alt={key}
                                style={{ imageRendering: 'pixelated' }}
                                className="w-11 h-16 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                              />
                            ))}
                          </div>
                        ) : (
                          MYTHIC_EVENT_ASSETS.monsters[selectedStage.bossEnemy.spriteId as keyof typeof MYTHIC_EVENT_ASSETS.monsters] && (
                            <img
                              src={MYTHIC_EVENT_ASSETS.monsters[selectedStage.bossEnemy.spriteId as keyof typeof MYTHIC_EVENT_ASSETS.monsters]}
                              alt={selectedStage.bossEnemy.name}
                              style={{ imageRendering: 'pixelated' }}
                              className="w-16 h-20 object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                            />
                          )
                        )}
                        <div className="min-w-0">
                          <span className="bg-rose-600/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            EVENT BOSS
                          </span>
                          <div className="text-xs font-bold text-white mt-1 leading-snug">
                            {selectedStage.bossEnemy.name}
                          </div>
                          <div className="text-[10px] text-amber-300 font-mono">
                            HP: {selectedStage.bossEnemy.hp.toLocaleString()} · ATK: {selectedStage.bossEnemy.atk}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                            สกิล: {selectedStage.bossEnemy.skillName}
                          </div>
                        </div>
                      </div>

                      {/* Drop Rewards */}
                      <div className="bg-[#0C0E1B] border border-[#232948] p-3 rounded space-y-2">
                        <div className="text-xs font-bold text-slate-300">ของรางวัลประจำด่าน</div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                          <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                            <Coins className="w-3.5 h-3.5" />
                            <span>+{selectedStage.tokenReward} Tokens</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-cyan-300">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>+{selectedStage.firstClearGems} First Gems</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-emerald-300">
                            <Zap className="w-3.5 h-3.5" />
                            <span>+{selectedStage.expReward} EXP</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-yellow-300">
                            <Coins className="w-3.5 h-3.5" />
                            <span>+{selectedStage.goldReward} Gold</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Battle Button */}
                  <div className="pt-2 border-t border-[#252C4C] flex items-center justify-between">
                    <div className="text-xs text-slate-400">
                      ใช้พลังงาน Energy: <span className="font-mono text-cyan-300 font-bold">{selectedStage.energyCost}</span>
                    </div>

                    <button
                      onClick={() => {
                        soundFx.tap();
                        onStartEventBattle(selectedStage);
                      }}
                      className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm rounded shadow-lg flex items-center gap-2 cursor-pointer transition-transform hover:scale-105 active:scale-95"
                    >
                      <Swords className="w-4 h-4" />
                      <span>เข้าสู่การต่อสู้ (BATTLE)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SHOP / EXCHANGE */}
          {activeTab === 'SHOP' && (
            <div className="space-y-4">
              <div className="bg-[#14182E] border border-amber-500/40 p-3 rounded-lg flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-amber-400" />
                    <span>ร้านค้าแลกเปลี่ยนเหรียญอีเวนต์ (MYTHIC EXCHANGE)</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    สะสม Mythic Tokens จากการเคลียร์ด่านและสุ่มกาชา เพื่อนำมาแลกตัวละคร UR/SSR และไอเทมพัฒนา
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-[#0A0C16] border border-amber-400/50 px-3 py-1.5 rounded font-mono font-bold text-sm text-amber-300">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span>{(eventState.tokens || 0).toLocaleString()}</span>
                  <span className="text-xs text-amber-200/70">TOKENS</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MYTHIC_SHOP_ITEMS.map((item) => {
                  const boughtCount = eventState.shopPurchases[item.id] || 0;
                  const isMaxed = item.maxPurchases ? boughtCount >= item.maxPurchases : false;
                  const canAfford = eventState.tokens >= item.costTokens;

                  return (
                    <div
                      key={item.id}
                      className="bg-[#12162C] border border-[#2B335A] rounded-lg p-3 flex flex-col justify-between space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        {item.charId && MYTHIC_EVENT_ASSETS.riders[item.charId as keyof typeof MYTHIC_EVENT_ASSETS.riders] ? (
                          <img
                            src={MYTHIC_EVENT_ASSETS.riders[item.charId as keyof typeof MYTHIC_EVENT_ASSETS.riders]}
                            alt={item.name}
                            style={{ imageRendering: 'pixelated' }}
                            className="w-14 h-16 object-contain shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                            {item.category === 'TICKET' ? (
                              <Ticket className="w-6 h-6 text-pink-400" />
                            ) : item.category === 'CATALYST' ? (
                              <Sparkles className="w-6 h-6 text-yellow-400" />
                            ) : (
                              <Coins className="w-6 h-6 text-amber-400" />
                            )}
                          </div>
                        )}

                        <div className="flex-1">
                          <div className="text-xs font-bold text-white leading-snug">{item.name}</div>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{item.description}</p>
                          {item.maxPurchases && (
                            <span className="text-[9px] font-mono text-slate-400 block mt-1">
                              ซื้อแล้ว: {boughtCount}/{item.maxPurchases}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#202644] flex items-center justify-between">
                        <div className="flex items-center gap-1 font-mono text-xs font-bold text-amber-300">
                          <Coins className="w-3.5 h-3.5 text-amber-400" />
                          <span>{item.costTokens.toLocaleString()}</span>
                        </div>

                        <button
                          disabled={isMaxed || !canAfford}
                          onClick={() => handleBuyShopItem(item)}
                          className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-all ${
                            isMaxed
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                              : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {isMaxed ? 'หมดแล้ว' : 'แลกรับ'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: MISSIONS */}
          {activeTab === 'MISSIONS' && (
            <div className="space-y-4">
              <div className="bg-[#14182E] border border-[#2D365C] p-3 rounded-lg flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>เป้าหมายกิจกรรมพิเศษ (EVENT MILESTONES)</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    ทำภารกิจเพื่อรับ Mythic Tokens และ Gems ฟรีตลอดช่วงเวลากิจกรรม
                  </p>
                </div>

                <button
                  onClick={handleClaimAllMissions}
                  className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 rounded font-black text-xs cursor-pointer shadow"
                >
                  รับทั้งหมด (Claim All)
                </button>
              </div>

              <div className="space-y-2">
                {MYTHIC_MISSIONS.map((mis) => {
                  const completed = mis.isCompleted(save);
                  const isClaimed = !!eventState.claimedMissions[mis.id];

                  return (
                    <div
                      key={mis.id}
                      className="bg-[#12162C] border border-[#2B335A] rounded-lg p-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          <span>{mis.title}</span>
                          {completed && <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-mono">COMPLETE</span>}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{mis.desc}</div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right font-mono text-xs">
                          <div className="text-amber-300 font-bold">+{mis.rewardTokens} Tokens</div>
                          <div className="text-cyan-300 text-[10px]">+{mis.rewardGems} Gems</div>
                        </div>

                        <button
                          disabled={!completed || isClaimed}
                          onClick={() => handleClaimMission(mis)}
                          className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                            isClaimed
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : completed
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isClaimed ? 'รับแล้ว' : completed ? 'รับรางวัล' : 'ยังไม่ผ่าน'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

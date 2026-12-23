import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Eye,
  Gift,
  HelpCircle,
  Home,
  Lock,
  Palette,
  Plus,
  Settings,
  Shield,
  Sparkles,
  Store,
  Swords,
  Ticket,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import nightCityBg from '../assets/images/home_cmd_night_city_1797935416869.jpg';
import cyberCoreBg from '../assets/images/home_cmd_cyber_core_1797935415686.jpg';
import goldenHorizonBg from '../assets/images/home_cmd_golden_horizon_1797935414726.jpg';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { MYTHIC_EVENT_DISABLED, isCharLocked } from '../data/contentLocks';
import { getRiderFormDef } from '../data/riderForms';
import {
  AnimState,
  CharacterDefinition,
  HomeCustomizationState,
  HomeThemeId,
  PlayerSaveState,
  Rarity,
  RiderFormMode,
  WishBannerId,
} from '../types/game';
import {
  IDLE_MIN_CLAIM_SEC,
  RARITY_COLORS,
  WISH_BANNERS,
  calculateIdleRewards,
  computeHeroStats,
  getCommanderProgress,
} from '../utils/gameLogic';
import { ITEM_ICON_GEM } from '../utils/patrolFarming';
import { soundFx } from '../utils/soundFx';
import { ElementBadge } from './ElementBadge';
import { ItemIcon } from './ItemIcon';
import { PixelSprite } from './PixelSprite';

import { ShopCategoryId } from '../types/shop';

export type HomeNavTarget = 'HOME' | 'HEROES' | 'TEAM' | 'INVENTORY' | 'SUMMON' | 'SHOP' | 'CODEX';

interface HomeLobbyViewProps {
  save: PlayerSaveState;
  claimableMissionsCount: number;
  pendingFriendRequestCount: number;
  rookieAllDone: boolean;
  patrolCapsules: number;
  patrolMaxCapsules: number;
  patrolIsRunning: boolean;
  parallaxEnabled: boolean;
  isLockedByOverlay: boolean;
  onNavigateTab: (tab: HomeNavTarget) => void;
  onOpenShop: (category?: ShopCategoryId) => void;
  onOpenModes: () => void;
  onOpenInfiniteBattle: () => void;
  onOpenSummonBanner: (bannerId: WishBannerId) => void;
  onOpenHeroDetails: (charId: string) => void;
  onOpenMissions: () => void;
  onOpenPatrol: () => void;
  onOpenLeaderboard: () => void;
  onOpenRedeem: () => void;
  onOpenProfile: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onClaimIdle: () => void;
  onUpdateHomeCustomization: (patch: Partial<HomeCustomizationState>) => void;
  onOpenMythicEvent?: () => void;
}

const HOME_THEMES: Array<{
  id: HomeThemeId;
  name: string;
  sub: string;
  image: string;
  fallbackGradient: string;
  accentHex: string;
  platformGlow: string;
  scrimClass: string;
}> = [
  {
    id: 'NIGHT_CITY',
    name: 'Night City HQ',
    sub: 'มหานครราตรี · ฐานหลัก',
    image: nightCityBg,
    fallbackGradient:
      'radial-gradient(ellipse at 50% 35%, #163056 0%, #0A1428 52%, #050912 100%)',
    accentHex: '#38BDF8',
    platformGlow: 'rgba(56, 189, 248, 0.5)',
    scrimClass: 'from-[#040914]/70 via-transparent to-[#040812]/80',
  },
  {
    id: 'CYBER_CORE',
    name: 'Cyber Core Vault',
    sub: 'ห้องเตาปฏิกรณ์มิติ',
    image: cyberCoreBg,
    fallbackGradient:
      'radial-gradient(ellipse at 50% 30%, #1C2754 0%, #0C1026 55%, #060711 100%)',
    accentHex: '#22D3EE',
    platformGlow: 'rgba(34, 211, 238, 0.55)',
    scrimClass: 'from-[#060714]/72 via-transparent to-[#050610]/82',
  },
  {
    id: 'GOLDEN_DAWN',
    name: 'Golden Horizon',
    sub: 'ระเบียงสนธยาทองคำ',
    image: goldenHorizonBg,
    fallbackGradient:
      'radial-gradient(ellipse at 50% 25%, #5C3A21 0%, #1E1C2D 55%, #090C16 100%)',
    accentHex: '#FBBF24',
    platformGlow: 'rgba(251, 191, 36, 0.48)',
    scrimClass: 'from-[#0B0914]/65 via-transparent to-[#060912]/82',
  },
];

const STAR_BADGE: Record<Rarity, string> = {
  SECRET: '★★★★★★',
  UR: '★★★★★',
  SSR: '★★★★',
  SR: '★★★★',
  R: '★★★',
};

const BOTTOM_NAV_ITEMS: Array<{
  id: HomeNavTarget;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'HOME', label: 'HOME', icon: Home },
  { id: 'HEROES', label: 'HEROES', icon: Shield },
  { id: 'TEAM', label: 'TEAM', icon: Users },
  { id: 'INVENTORY', label: 'BAG', icon: Backpack },
  { id: 'SUMMON', label: 'SUMMON', icon: Sparkles },
  { id: 'SHOP', label: 'SHOP', icon: Store },
  { id: 'CODEX', label: 'CODEX', icon: BookOpen },
];

const HOLO_MOTES = [
  { left: '12%', bottom: '18%', delay: '0s', dur: '9s', size: 3, color: '#38BDF8' },
  { left: '24%', bottom: '12%', delay: '2.2s', dur: '11s', size: 2, color: '#EAB308' },
  { left: '36%', bottom: '20%', delay: '4.1s', dur: '8.5s', size: 3, color: '#22D3EE' },
  { left: '48%', bottom: '14%', delay: '1.3s', dur: '12s', size: 2, color: '#EC4899' },
  { left: '61%', bottom: '22%', delay: '3.5s', dur: '10s', size: 3, color: '#38BDF8' },
  { left: '72%', bottom: '16%', delay: '5.0s', dur: '9.5s', size: 2, color: '#EAB308' },
  { left: '84%', bottom: '20%', delay: '0.8s', dur: '10.5s', size: 3, color: '#22D3EE' },
  { left: '28%', bottom: '32%', delay: '6.2s', dur: '13s', size: 2, color: '#38BDF8' },
  { left: '66%', bottom: '28%', delay: '2.8s', dur: '11.5s', size: 2, color: '#EC4899' },
  { left: '54%', bottom: '10%', delay: '4.8s', dur: '9.2s', size: 3, color: '#FBBF24' },
];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const HomeLobbyView: React.FC<HomeLobbyViewProps> = ({
  save,
  claimableMissionsCount,
  pendingFriendRequestCount,
  rookieAllDone,
  patrolCapsules,
  patrolMaxCapsules,
  patrolIsRunning,
  parallaxEnabled,
  isLockedByOverlay,
  onNavigateTab,
  onOpenShop,
  onOpenModes,
  onOpenInfiniteBattle,
  onOpenSummonBanner,
  onOpenHeroDetails,
  onOpenMissions,
  onOpenPatrol,
  onOpenLeaderboard,
  onOpenRedeem,
  onOpenProfile,
  onOpenGuide,
  onOpenSettings,
  onToggleSound,
  onClaimIdle,
  onUpdateHomeCustomization,
  onOpenMythicEvent,
}) => {
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [parallaxOffset, setParallaxOffset] = useState({ x: 0, y: 0 });
  const [selectedRiderId, setSelectedRiderId] = useState<string | null>(null);
  const [riderAnimMap, setRiderAnimMap] = useState<Record<string, AnimState>>({});
  const [riderPulseId, setRiderPulseId] = useState<string | null>(null);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [customizeTab, setCustomizeTab] = useState<'RIDER' | 'THEME'>('THEME');
  const [brokenBgSet, setBrokenBgSet] = useState<Record<string, boolean>>({});
  const lastTapAudioRef = useRef<number>(0);
  const animTimerRef = useRef<Record<string, number>>({});
  const poseToggleRef = useRef<number>(0);

  // Live 1s clock for Idle Rewards counter & cap progress
  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Cleanup rider animation timers on unmount
  useEffect(() => {
    return () => {
      Object.values(animTimerRef.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Real active banners only
  const activeBanners = useMemo(() => {
    const list: WishBannerId[] = MYTHIC_EVENT_DISABLED
      ? ['EVENT_1', 'EVENT_2']
      : ['MYTHIC', 'EVENT_1', 'EVENT_2'];
    return list
      .map((id) => WISH_BANNERS[id])
      .filter((b) => Boolean(b));
  }, []);

  // Auto-rotate featured event banner every 6.5s
  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const id = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [activeBanners.length]);

  const currentBanner = activeBanners[bannerIndex % Math.max(1, activeBanners.length)] || WISH_BANNERS.EVENT_1;
  const featuredBannerCharId = currentBanner.featuredUrId || currentBanner.featuredUrIds?.[0] || 'PR-001';
  const featuredBannerChar = CHARACTER_MAP[featuredBannerCharId] || CHARACTERS[0];

  // Current theme
  const activeThemeId: HomeThemeId = save.homeCustomization?.themeId || 'NIGHT_CITY';
  const activeTheme = HOME_THEMES.find((t) => t.id === activeThemeId) || HOME_THEMES[0];

  // Commander level & idle rewards
  const commanderProgress = getCommanderProgress(save);
  const idleReward = useMemo(
    () => calculateIdleRewards(save.lastIdleClaimAt, save.clearedStages.length),
    [save.lastIdleClaimAt, save.clearedStages.length, nowTs]
  );
  const idleCanClaim = idleReward.elapsedSec >= IDLE_MIN_CLAIM_SEC;
  const idleRemainingSec = Math.max(0, IDLE_MIN_CLAIM_SEC - idleReward.elapsedSec);
  const idleFillPct = Math.min(100, Math.round((idleReward.elapsedSec / (60 * 60 * 8)) * 100));

  // Build actual 3-Rider stage formation from real save.teamIds & featuredRiderId
  const stageSlots = useMemo(() => {
    const validTeam = save.teamIds.filter(
      (id): id is string =>
        Boolean(id && CHARACTER_MAP[id] && !isCharLocked(id) && save.heroes[id]?.unlocked)
    );
    const customFeaturedId = save.homeCustomization?.featuredRiderId;
    const validFeatured =
      customFeaturedId &&
      CHARACTER_MAP[customFeaturedId] &&
      !isCharLocked(customFeaturedId) &&
      save.heroes[customFeaturedId]?.unlocked
        ? customFeaturedId
        : null;

    const centerId = validFeatured || validTeam[0] || null;
    const remaining = validTeam.filter((id) => id !== centerId);
    const leftId = remaining[0] || null;
    const rightId = remaining[1] || null;

    return {
      left: leftId ? CHARACTER_MAP[leftId] : null,
      center: centerId ? CHARACTER_MAP[centerId] : null,
      right: rightId ? CHARACTER_MAP[rightId] : null,
      hasAnyRider: Boolean(centerId),
      unlockedCount: Object.values(save.heroes).filter(
        (h) => h.unlocked && CHARACTER_MAP[h.charId] && !isCharLocked(h.charId)
      ).length,
    };
  }, [save.teamIds, save.heroes, save.homeCustomization?.featuredRiderId]);

  // All obtainable characters for customization picker (unlocked first, locked visibly disabled)
  const customizableRiders = useMemo(() => {
    return CHARACTERS.filter((c) => !isCharLocked(c.id)).sort((a, b) => {
      const ua = save.heroes[a.id]?.unlocked ? 1 : 0;
      const ub = save.heroes[b.id]?.unlocked ? 1 : 0;
      if (ua !== ub) return ub - ua;
      return a.codexIndex - b.codexIndex;
    });
  }, [save.heroes]);

  // Profile avatar character
  const avatarChar =
    (save.profile?.avatarCharId &&
      CHARACTER_MAP[save.profile.avatarCharId] &&
      !isCharLocked(save.profile.avatarCharId) &&
      CHARACTER_MAP[save.profile.avatarCharId]) ||
    stageSlots.center ||
    CHARACTERS[0];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!parallaxEnabled || isLockedByOverlay) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setParallaxOffset({ x: nx * -16, y: ny * -10 });
  };

  const handleMouseLeave = () => {
    setParallaxOffset({ x: 0, y: 0 });
  };

  const handleTapRider = (char: CharacterDefinition) => {
    if (isLockedByOverlay) return;
    const now = Date.now();
    // Debounce interaction audio so rapid taps never glitch or overlap
    if (now - lastTapAudioRef.current >= 280) {
      lastTapAudioRef.current = now;
      if (poseToggleRef.current % 2 === 0) {
        soundFx.sparkle();
      } else {
        soundFx.buff('ui');
      }
    }
    const nextAnim: AnimState = poseToggleRef.current % 2 === 0 ? 'VICTORY' : 'SKILL';
    poseToggleRef.current += 1;

    setSelectedRiderId(char.id);
    setRiderPulseId(char.id);
    setRiderAnimMap((prev) => ({ ...prev, [char.id]: nextAnim }));

    if (animTimerRef.current[char.id]) {
      window.clearTimeout(animTimerRef.current[char.id]);
    }
    animTimerRef.current[char.id] = window.setTimeout(() => {
      setRiderAnimMap((prev) => ({ ...prev, [char.id]: 'IDLE' }));
      setRiderPulseId((prev) => (prev === char.id ? null : prev));
    }, 1350);
  };

  const selectedRider = selectedRiderId ? CHARACTER_MAP[selectedRiderId] || null : null;
  const selectedHeroProg = selectedRider ? save.heroes[selectedRider.id] : null;
  const selectedRiderForm: RiderFormMode =
    selectedHeroProg?.formUnlocked && selectedHeroProg.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
  const selectedFormDef =
    selectedRider && selectedRiderForm === 'FINAL'
      ? getRiderFormDef(selectedRider.id)
      : undefined;
  const selectedStats =
    selectedRider && selectedHeroProg
      ? computeHeroStats(selectedRider, selectedHeroProg, save.inventory, save.base?.research)
      : null;

  const isRookieSummon = save.tutorialStep === 'NEED_SUMMON';
  const isRookieTeam = save.tutorialStep === 'NEED_TEAM';

  const renderRiderPedestal = (
    char: CharacterDefinition | null,
    slotKey: 'left' | 'center' | 'right'
  ) => {
    const isCenter = slotKey === 'center';
    const spritePx = isCenter ? 156 : 118;
    const isSelected = Boolean(char && selectedRiderId === char.id);
    const isPulsing = Boolean(char && riderPulseId === char.id);

    if (!char) {
      return (
        <button
          key={`empty-${slotKey}`}
          type="button"
          onClick={() => {
            soundFx.tap();
            onNavigateTab('TEAM');
          }}
          className={`group relative flex flex-col items-center justify-end cursor-pointer transition-transform hover:-translate-y-1 ${
            isCenter ? 'home-pedestal-center z-20' : 'home-pedestal-wing z-10'
          }`}
          title="แตะเพื่อจัดทีมไรเดอร์"
        >
          <div
            className={`flex flex-col items-center justify-center border border-dashed border-cyan-300/45 bg-[#061122]/45 group-hover:bg-cyan-500/15 group-hover:border-cyan-300 transition-colors ${
              isCenter ? 'w-24 h-28 sm:w-28 sm:h-32' : 'w-20 h-24 sm:w-24 sm:h-28'
            }`}
          >
            <Plus className="w-6 h-6 text-cyan-300/80 group-hover:text-cyan-200 mb-1" />
            <span className="text-[10px] font-mono font-bold text-cyan-200/90 whitespace-nowrap">
              จัดทีม
            </span>
          </div>
          {/* Holographic Floor Pad */}
          <div
            className={`home-holo-pad mt-2 ${
              isCenter ? 'w-32 sm:w-44 h-6 sm:h-8' : 'w-24 sm:w-32 h-5 sm:h-6'
            }`}
            style={{
              borderColor: 'rgba(56, 189, 248, 0.45)',
              boxShadow: '0 0 18px rgba(56, 189, 248, 0.25), inset 0 0 12px rgba(56, 189, 248, 0.18)',
            }}
          />
        </button>
      );
    }

    const prog = save.heroes[char.id];
    const formMode: RiderFormMode =
      prog?.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
    const anim = riderAnimMap[char.id] || 'IDLE';
    const customImg =
      formMode === 'FINAL' ? undefined : prog?.customFullBodyImage || prog?.customBattleImage;

    return (
      <div
        key={`${slotKey}-${char.id}`}
        className={`relative flex flex-col items-center justify-end ${
          isCenter ? 'home-pedestal-center z-20 -mb-1 sm:-mb-2' : 'home-pedestal-wing z-10'
        }`}
      >
        {/* Subtle vertical hologram light column behind featured center rider */}
        {isCenter && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-36 sm:w-52 h-44 sm:h-60 opacity-45"
            style={{
              background: `linear-gradient(to top, ${activeTheme.platformGlow}, rgba(56,189,248,0.06) 65%, transparent 100%)`,
              clipPath: 'polygon(18% 0%, 82% 0%, 100% 100%, 0% 100%)',
            }}
          />
        )}

        {/* Clickable Rider sprite button */}
        <button
          type="button"
          onClick={() => handleTapRider(char)}
          aria-label={`โต้ตอบกับ ${char.name}`}
          className={`relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-transform duration-200 ${
            isPulsing ? 'home-rider-bounce' : 'hover:-translate-y-1'
          }`}
        >
          {/* Floating ground contact shadow & aura */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-2/3 h-3 rounded-full blur-xs"
            style={{ backgroundColor: isCenter ? 'rgba(0,0,0,0.65)' : 'rgba(0,0,0,0.55)' }}
          />
          <div
            className={
              isCenter
                ? 'home-rider-sprite-center relative z-10 flex items-end justify-center'
                : 'home-rider-sprite-wing relative z-10 flex items-end justify-center'
            }
          >
            <PixelSprite
              character={char}
              mode="FULL_BODY"
              anim={anim}
              size={spritePx}
              formMode={formMode}
              customImageUrl={customImg}
              className="pixelated drop-shadow-[0_10px_18px_rgba(0,0,0,0.72)]"
            />
          </div>
          {isSelected && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-cyan-300 shadow-[0_0_10px_#38BDF8]"
            />
          )}
        </button>

        {/* Holographic circular platform */}
        <div className="relative flex flex-col items-center -mt-2 sm:-mt-3 pointer-events-none">
          <div
            className={`home-holo-pad ${
              isCenter ? 'w-36 sm:w-48 h-7 sm:h-9' : 'w-26 sm:w-34 h-5 sm:h-7'
            } ${isPulsing ? 'home-holo-pad-pulse' : ''}`}
            style={{
              borderColor: isCenter ? activeTheme.accentHex : 'rgba(56, 189, 248, 0.55)',
              boxShadow: isCenter
                ? `0 0 26px ${activeTheme.platformGlow}, inset 0 0 18px ${activeTheme.platformGlow}`
                : '0 0 16px rgba(56, 189, 248, 0.35), inset 0 0 12px rgba(56, 189, 248, 0.22)',
            }}
          />
          <div className="mt-1 px-2 py-0.5 bg-[#060C18]/80 border border-white/12 text-center leading-none">
            <div
              className={`font-bold text-white truncate max-w-[100px] sm:max-w-[132px] ${
                isCenter ? 'text-[10px] sm:text-[11px] text-amber-200' : 'text-[9px] sm:text-[10px]'
              }`}
            >
              {char.name.replace('Kamen Rider ', '')}
            </div>
            <div className="text-[8.5px] font-mono text-cyan-300 tabular-nums mt-0.5">
              LV {prog?.level || 1}
              {formMode === 'FINAL' ? ' · FINAL' : ''}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="home-lobby-root relative w-full h-full overflow-hidden flex flex-col text-[#F1EDE4] select-none"
      style={{ background: activeTheme.fallbackGradient }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* BACKGROUND LAYER: High-res Pixel Art Command Center with smooth parallax */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        {!brokenBgSet[activeTheme.id] && (
          <img
            src={activeTheme.image}
            alt=""
            referrerPolicy="no-referrer"
            onError={() =>
              setBrokenBgSet((prev) => ({ ...prev, [activeTheme.id]: true }))
            }
            className="w-full h-full object-cover object-center transition-transform duration-300 ease-out will-change-transform"
            style={{
              transform: parallaxEnabled
                ? `translate3d(${parallaxOffset.x}px, ${parallaxOffset.y}px, 0) scale(1.06)`
                : 'scale(1.02)',
            }}
          />
        )}

        {/* Atmospheric edge scrims (keeps center window & floor bright and clear) */}
        <div className={`absolute inset-0 bg-gradient-to-b ${activeTheme.scrimClass}`} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040914]/65 via-transparent to-[#040914]/68" />

        {/* Subtle drifting light beam across upper viewport */}
        <div className="home-light-drift absolute inset-y-0 -left-1/3 w-2/3 opacity-20" />

        {/* Crisp holographic floating motes (compositor-only) */}
        {HOLO_MOTES.map((m, i) => (
          <span
            key={i}
            className="home-holo-mote absolute rounded-full"
            style={{
              left: m.left,
              bottom: m.bottom,
              width: m.size,
              height: m.size,
              backgroundColor: m.color,
              boxShadow: `0 0 8px ${m.color}`,
              animationDelay: m.delay,
              animationDuration: m.dur,
            }}
          />
        ))}
      </div>

      {/* TOP STATUS BAR */}
      <header className="home-topbar relative z-30 shrink-0 h-12 sm:h-14 bg-[#060C18]/78 backdrop-blur-xs border-b border-cyan-400/25 pl-safe pr-safe pt-safe">
        <div className="w-full h-full max-w-[1880px] mx-auto px-2 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
        {/* Left: Commander Profile & Friends */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onOpenProfile();
            }}
            className="home-profile-btn relative h-9 sm:h-10 bg-gradient-to-r from-[#0D1A32] via-[#101C36] to-[#0B1528] hover:brightness-115 border border-cyan-400/45 hover:border-amber-300/80 pl-1 pr-2 sm:pr-3 flex items-center gap-1.5 sm:gap-2 shrink-0 transition-all cursor-pointer shadow-lg"
            title="โปรไฟล์ผู้บัญชาการและเพื่อนออนไลน์"
          >
            <span className="home-profile-avatar w-7 h-7 sm:w-8 sm:h-8 bg-[#060C18] border border-amber-300/60 flex items-center justify-center overflow-hidden shrink-0">
              <PixelSprite
                character={avatarChar}
                mode="FULL_BODY"
                anim="IDLE"
                size={30}
                customImageUrl={save.heroes[avatarChar.id]?.customFullBodyImage}
              />
            </span>
            <div className="flex flex-col items-start justify-center min-w-0 leading-none gap-1">
              <div className="flex items-center gap-1">
                <span className="home-profile-name text-[11px] sm:text-xs font-bold text-[#F8F3E6] truncate max-w-[70px] sm:max-w-[126px]">
                  {save.playerName || 'Commander'}
                </span>
                <span className="text-[10px] font-mono font-bold text-amber-300 whitespace-nowrap tabular-nums">
                  LV {commanderProgress.level}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="home-profile-xp w-12 sm:w-24 h-1.5 bg-[#040812] border border-white/15 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all"
                    style={{ width: `${commanderProgress.progressPct}%` }}
                  />
                </div>
                <span className="hidden md:inline text-[9.5px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
                  {commanderProgress.currentLevelExp.toLocaleString()}/
                  {commanderProgress.nextLevelExp.toLocaleString()}
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 pl-2 ml-0.5 border-l border-white/15 text-[10px] font-mono text-cyan-200 shrink-0">
              <Users className="w-3.5 h-3.5 text-cyan-300" />
              {pendingFriendRequestCount > 0 && (
                <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {pendingFriendRequestCount}
                </span>
              )}
            </span>
          </button>

          {/* Subtle command center wordmark (hidden on small screens) */}
          <div className="hidden xl:flex flex-col leading-none pl-2 border-l border-white/10">
            <span
              className="text-[11px] font-bold tracking-[0.14em] text-cyan-200 whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              RIDER COMMAND CENTER
            </span>
            <span className="text-[10px] text-slate-400 whitespace-nowrap mt-0.5">
              {activeTheme.name} · FL {save.infiniteFloor || 1}
            </span>
          </div>
        </div>

        {/* Right: Live Currencies + Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Gold + Add (opens GOLD EXCHANGE) */}
          <div className="h-8 sm:h-9 bg-[#091224]/92 border border-amber-400/35 pl-2 pr-1 flex items-center gap-1.5 text-[11px] sm:text-xs font-mono tabular-nums whitespace-nowrap">
            <ItemIcon id="gold" size={16} />
            <span className="text-amber-300 font-bold">{save.gold.toLocaleString()}</span>
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onOpenShop('GOLD_EXCHANGE');
              }}
              aria-label="ไปที่หน้าแลกเปลี่ยนทอง"
              title="ไปที่ GOLD EXCHANGE"
              className="w-5 h-5 sm:w-6 sm:h-6 bg-amber-500 hover:bg-amber-400 text-[#040914] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>

          {/* Gems + Add (opens GEM CENTER) */}
          <div className="h-8 sm:h-9 bg-[#091224]/92 border border-cyan-400/40 pl-1.5 sm:pl-2 pr-1 flex items-center gap-1.5 text-[11px] sm:text-xs font-mono tabular-nums whitespace-nowrap">
            <img
              src={ITEM_ICON_GEM}
              alt="Gems"
              className="w-4 h-4 sm:w-5 sm:h-5 object-contain shrink-0"
            />
            <span className="text-cyan-300 font-bold">{save.gems.toLocaleString()}</span>
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onOpenShop('GEM_CENTER');
              }}
              aria-label="ไปที่ศูนย์เติมเพชร"
              title="ไปที่ GEM CENTER"
              className="w-5 h-5 sm:w-6 sm:h-6 bg-cyan-500 hover:bg-cyan-400 text-[#040914] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={save.soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
            title={save.soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
            className="home-utility-btn w-8 h-8 sm:w-9 sm:h-9 bg-[#0D162B]/90 hover:bg-[#172544] border border-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            {save.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {/* Guide / Info */}
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onOpenGuide();
            }}
            aria-label="คู่มือผู้เล่นใหม่"
            title="คู่มือผู้เล่นใหม่"
            className="home-utility-btn relative w-8 h-8 sm:w-9 sm:h-9 bg-[#0D162B]/90 hover:bg-[#172544] border border-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <HelpCircle className="w-4 h-4 text-cyan-200" />
            {!rookieAllDone && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 border border-[#060C18]" />
            )}
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onOpenSettings();
            }}
            aria-label="การตั้งค่า"
            title="การตั้งค่า"
            className="home-utility-btn w-8 h-8 sm:w-9 sm:h-9 bg-[#0D162B]/90 hover:bg-[#172544] border border-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <Settings className="w-4 h-4 text-slate-200" />
          </button>
        </div>
        </div>
      </header>

      {/* MAIN MIDDLE WORKSPACE (Left Quick Dock | Open Center 3-Rider Stage | Right Events & Idle + Battle CTA) */}
      <div className="home-main-row relative z-20 flex-1 min-h-0 w-full max-w-[1880px] mx-auto flex items-stretch justify-between px-1.5 sm:px-4 py-1.5 sm:py-3 gap-1.5 sm:gap-3 lg:gap-4 pl-safe pr-safe overflow-hidden">
        {/* LEFT COMPACT QUICK ACCESS COLUMN */}
        <aside className="home-quick-col flex flex-col justify-center gap-1 sm:gap-2 w-[54px] sm:w-[74px] lg:w-[82px] shrink-0 overflow-y-auto no-scrollbar py-0.5">
          {[
            {
              key: 'missions',
              label: 'QUEST',
              icon: ClipboardCheck,
              iconClass: 'text-emerald-300',
              badge: claimableMissionsCount > 0 ? String(claimableMissionsCount) : null,
              onClick: onOpenMissions,
            },
            {
              key: 'idle',
              label: 'CHEST',
              icon: Gift,
              iconClass: idleCanClaim ? 'text-amber-300' : 'text-slate-400',
              badge: idleCanClaim ? '!' : null,
              onClick: () => {
                if (idleCanClaim) onClaimIdle();
              },
            },
            {
              key: 'patrol',
              label: 'PATROL',
              icon: Compass,
              iconClass: patrolIsRunning ? 'text-cyan-300' : 'text-sky-300',
              badge: `${patrolCapsules}/${patrolMaxCapsules}`,
              badgeNeutral: true,
              onClick: onOpenPatrol,
            },
            {
              key: 'rank',
              label: 'RANK',
              icon: Trophy,
              iconClass: 'text-amber-300',
              badge: null,
              onClick: onOpenLeaderboard,
            },
            {
              key: 'redeem',
              label: 'CODE',
              icon: Ticket,
              iconClass: 'text-pink-300',
              badge: null,
              onClick: onOpenRedeem,
            },
            {
              key: 'customize',
              label: 'HOME',
              icon: Palette,
              iconClass: 'text-cyan-300',
              badge: null,
              onClick: () => {
                setCustomizeTab('THEME');
                setShowCustomizeModal(true);
              },
            },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => {
                  soundFx.tap();
                  btn.onClick();
                }}
                className="home-quick-btn relative w-full min-h-[40px] sm:min-h-[46px] px-1 py-1 bg-[#081224]/82 hover:bg-[#102242]/92 border border-white/15 hover:border-cyan-300/65 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer backdrop-blur-xs"
              >
                {btn.badge && (
                  <span
                    className={`absolute -top-1 -right-1 px-1 min-w-[16px] h-[15px] text-[8.5px] font-mono font-bold flex items-center justify-center border border-[#050912] tabular-nums ${
                      btn.badgeNeutral
                        ? 'bg-[#0D1A30] text-cyan-200 border-cyan-400/50'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    {btn.badge}
                  </span>
                )}
                <Icon className={`w-4 h-4 ${btn.iconClass} shrink-0`} />
                <span className="text-[8.5px] sm:text-[9px] font-mono font-bold tracking-wide text-slate-200 whitespace-nowrap">
                  {btn.label}
                </span>
              </button>
            );
          })}

          {!MYTHIC_EVENT_DISABLED && onOpenMythicEvent && (
            <button
              type="button"
              onClick={() => {
                soundFx.sparkle();
                onOpenMythicEvent();
              }}
              className="relative w-full min-h-[40px] sm:min-h-[46px] px-1 py-1 bg-gradient-to-b from-fuchsia-950/90 to-[#0B1024]/92 border border-fuchsia-400/60 hover:border-amber-300 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-[8.5px] sm:text-[9px] font-mono font-bold text-amber-200 whitespace-nowrap">
                EVENT
              </span>
            </button>
          )}
        </aside>

        {/* CENTER STAGE: ACTIVE 3-RIDER TEAM ON HOLOGRAPHIC PLATFORMS */}
        <section
          aria-label="Active Rider Team Display"
          className="relative flex-1 min-w-0 flex flex-col items-center justify-end pb-3 sm:pb-6 md:pb-8"
        >
          {/* Floating Hologram Info Card when a Rider is tapped */}
          {selectedRider && selectedHeroProg && selectedStats && (
            <div className="home-rider-card absolute top-1 sm:top-3 left-1/2 -translate-x-1/2 z-30 w-[264px] sm:w-[300px] bg-[#071122]/94 backdrop-blur-sm border border-cyan-300/70 shadow-[0_12px_36px_rgba(0,0,0,0.75)] p-2.5 sm:p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        RARITY_COLORS[selectedRider.rarity].text
                      }`}
                    >
                      {STAR_BADGE[selectedRider.rarity]} {selectedRider.rarity}
                    </span>
                    <span className="text-[9.5px] font-mono text-slate-400">
                      {selectedRider.role}
                    </span>
                    {selectedFormDef && (
                      <span className="text-[9px] font-mono font-bold px-1 bg-amber-500/20 text-amber-300 border border-amber-400/50">
                        {selectedFormDef.badgeLabel}
                      </span>
                    )}
                  </div>
                  <h3
                    className="text-xs sm:text-sm font-bold text-white truncate mt-0.5"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {selectedFormDef ? selectedFormDef.formName : selectedRider.name}
                  </h3>
                  <div className="text-[10px] text-slate-300 truncate">
                    {selectedFormDef ? selectedFormDef.formTitle : selectedRider.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRiderId(null)}
                  aria-label="ปิดข้อมูลไรเดอร์"
                  className="text-slate-400 hover:text-white p-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px] font-mono border-t border-white/10 pt-2">
                <ElementBadge element={selectedRider.element} size="xs" showLabel />
                <div className="flex items-center gap-2 text-slate-200 tabular-nums">
                  <span>LV {selectedHeroProg.level}</span>
                  <span className="text-amber-300 font-bold">
                    PWR {selectedStats.power.toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  onOpenHeroDetails(selectedRider.id);
                }}
                className="w-full min-h-[34px] bg-gradient-to-r from-cyan-500/25 to-sky-500/35 hover:from-cyan-500/40 hover:to-sky-500/50 border border-cyan-300/70 text-cyan-100 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>ดูรายละเอียด</span>
              </button>
            </div>
          )}

          {/* Empty-roster hint above center pad if no Riders unlocked yet */}
          {!stageSlots.hasAnyRider && (
            <div className="mb-4 px-3.5 py-2 bg-[#071122]/85 border border-amber-400/55 text-center max-w-xs space-y-1.5">
              <div className="text-xs font-bold text-amber-300">
                {stageSlots.unlockedCount === 0
                  ? 'ยังไม่มีไรเดอร์ในคลัง'
                  : 'ยังไม่ได้จัดทีมหน้าหลัก'}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  onNavigateTab(stageSlots.unlockedCount === 0 ? 'SUMMON' : 'TEAM');
                }}
                className="px-3 py-1 bg-[#D9B675] hover:bg-[#E7C98A] text-[#090B14] text-[11px] font-bold cursor-pointer"
              >
                {stageSlots.unlockedCount === 0 ? 'ไปสุ่มไรเดอร์' : 'จัดทีมทันที'}
              </button>
            </div>
          )}

          {/* 3-Rider Formation on Glowing Holographic Platforms */}
          <div className="home-formation flex items-end justify-center gap-1.5 sm:gap-4 md:gap-7 lg:gap-11 max-w-full min-w-0">
            {renderRiderPedestal(stageSlots.left, 'left')}
            {renderRiderPedestal(stageSlots.center, 'center')}
            {renderRiderPedestal(stageSlots.right, 'right')}
          </div>

          {/* Interactive subtle hint caption (only when card closed and has riders) */}
          {stageSlots.hasAnyRider && !selectedRider && (
            <div className="home-stage-hint hidden sm:block mt-2 text-[10px] font-mono text-cyan-200/70 tracking-wider whitespace-nowrap">
              แตะไรเดอร์เพื่อโต้ตอบและดูข้อมูล
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Rotating Event Banner + Compact Idle Rewards + Large Gold BATTLE CTA */}
        <aside className="home-right-col flex flex-col justify-between gap-1.5 sm:gap-2 w-[166px] sm:w-[218px] lg:w-[258px] xl:w-[276px] shrink-0 min-h-0 overflow-y-auto no-scrollbar">
          <div className="home-right-cards space-y-1.5 sm:space-y-2 min-w-0">
            {/* Rotating Real Featured Event Banner */}
            <div className="home-event-card relative bg-[#071122]/88 backdrop-blur-xs border border-cyan-400/40 overflow-hidden shadow-xl">
              <div className="home-event-head px-2 py-1 sm:px-2.5 sm:py-1.5 bg-gradient-to-r from-[#0F2142] via-[#131C3A] to-[#0A1326] border-b border-white/10 flex items-center justify-between gap-1">
                <span className="text-[9px] sm:text-[9.5px] font-mono font-bold text-amber-300 tracking-wider uppercase truncate">
                  FEATURED EVENT
                </span>
                {activeBanners.length > 1 && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setBannerIndex(
                          (prev) => (prev - 1 + activeBanners.length) % activeBanners.length
                        );
                      }}
                      aria-label="แบนเนอร์ก่อนหน้า"
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setBannerIndex((prev) => (prev + 1) % activeBanners.length);
                      }}
                      aria-label="แบนเนอร์ถัดไป"
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  onOpenSummonBanner(currentBanner.id);
                }}
                className="home-event-body w-full p-1.5 sm:p-2.5 flex items-center gap-1.5 sm:gap-2 text-left hover:bg-cyan-500/10 transition-colors cursor-pointer"
              >
                <div className="home-event-sprite w-10 h-10 sm:w-14 sm:h-14 bg-[#040914]/90 border border-amber-400/45 flex items-center justify-center shrink-0 overflow-hidden">
                  <PixelSprite
                    character={featuredBannerChar}
                    mode="FULL_BODY"
                    anim="IDLE"
                    size={54}
                    className="pixelated aspect-square object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div
                    className="text-[10px] sm:text-xs font-bold text-white truncate"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {currentBanner.title}
                  </div>
                  <div className="home-event-sub text-[9px] sm:text-[9.5px] text-slate-300 line-clamp-1 sm:line-clamp-2 leading-tight">
                    {currentBanner.subtitle}
                  </div>
                  <div className="text-[9px] sm:text-[9.5px] font-mono font-bold text-cyan-300 whitespace-nowrap">
                    ดูตู้กาชา →
                  </div>
                </div>
              </button>

              {activeBanners.length > 1 && (
                <div className="home-event-dots flex items-center justify-center gap-1 pb-1 sm:pb-1.5">
                  {activeBanners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBannerIndex(idx)}
                      aria-label={`เลือก ${b.title}`}
                      className={`h-1 transition-all cursor-pointer ${
                        idx === bannerIndex % activeBanners.length
                          ? 'w-4 bg-cyan-300'
                          : 'w-1.5 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Compact Idle Rewards Panel */}
            <div className="home-idle-card bg-[#071122]/88 backdrop-blur-xs border border-amber-400/35 p-1.5 sm:p-2.5 space-y-1 sm:space-y-1.5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 min-w-0">
                  <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="text-[10px] font-mono font-bold text-amber-200 whitespace-nowrap">
                    IDLE REWARDS
                  </span>
                </div>
                <span className="text-[9.5px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
                  {formatDuration(idleReward.elapsedSec)} / 8h
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#040812] border border-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-cyan-300 transition-all"
                  style={{ width: `${idleFillPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                  <ItemIcon id="gold" size={14} />+{idleReward.gold.toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                  <ItemIcon id="exp" size={14} />+{idleReward.exp.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                disabled={!idleCanClaim}
                onClick={onClaimIdle}
                className={`w-full min-h-[34px] text-[10.5px] font-bold font-mono flex items-center justify-center gap-1 transition-all ${
                  idleCanClaim
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-300 hover:brightness-110 text-[#090B14] cursor-pointer'
                    : 'bg-[#101A2F] text-slate-500 border border-white/10 cursor-not-allowed'
                }`}
              >
                {idleCanClaim ? 'รับรางวัลสะสม' : `รออีก ${idleRemainingSec} วินาที`}
              </button>
            </div>
          </div>

          {/* Lower-Right: Infinite Battle status link + LARGE PREMIUM GOLD BATTLE CTA */}
          <div className="space-y-1.5 mt-auto">
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onOpenInfiniteBattle();
              }}
              className="w-full min-h-[32px] px-2.5 bg-[#071122]/85 hover:bg-[#0E203E] border border-orange-400/45 flex items-center justify-between text-[10px] font-mono transition-colors cursor-pointer"
            >
              <span className="text-orange-300 font-bold whitespace-nowrap">
                INFINITE FL {save.infiniteFloor || 1}
              </span>
              <span className="text-slate-300 tabular-nums whitespace-nowrap">
                BEST {save.infiniteBestFloor || 0} →
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onOpenModes();
              }}
              className="home-battle-cta relative w-full min-h-[54px] sm:min-h-[64px] px-4 overflow-hidden flex items-center justify-center gap-2.5 cursor-pointer transition-transform active:translate-y-[2px]"
            >
              <span aria-hidden="true" className="home-cta-sheen pointer-events-none" />
              <Swords className="w-5 h-5 sm:w-6 sm:h-6 text-[#0A0C14] shrink-0 drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]" />
              <div className="flex flex-col items-start leading-none">
                <span
                  className="text-base sm:text-xl font-bold tracking-wider text-[#0A0C14] whitespace-nowrap"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  BATTLE
                </span>
                <span className="text-[9.5px] sm:text-[10px] font-bold text-[#2B1F06] whitespace-nowrap mt-0.5">
                  เลือกโหมดต่อสู้
                </span>
              </div>
            </button>
          </div>
        </aside>
      </div>

      {/* PERSISTENT BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Main Lobby Navigation"
        className="home-bottom-nav relative z-30 shrink-0 h-12 sm:h-14 pb-safe bg-[#060C18]/88 backdrop-blur-sm border-t border-cyan-400/25 pl-safe pr-safe"
      >
        <div className="w-full h-full max-w-[1880px] mx-auto flex items-stretch justify-center px-2 sm:px-6 gap-1 sm:gap-2">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === 'HOME';
          const tutorialBadge =
            isRookieSummon && item.id === 'SUMMON'
              ? '1'
              : isRookieTeam && item.id === 'TEAM'
                ? '2'
                : null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'HOME') return;
                soundFx.tap();
                onNavigateTab(item.id);
              }}
              className={`relative flex-1 max-w-[140px] px-1.5 sm:px-3 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 text-[9px] sm:text-xs font-bold whitespace-nowrap transition-colors ${
                isActive
                  ? 'text-cyan-200 cursor-default'
                  : tutorialBadge
                    ? 'text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20 cursor-pointer'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-2 right-2 h-[2px] bg-gradient-to-r from-cyan-400 via-amber-300 to-cyan-400"
                />
              )}
              {tutorialBadge && (
                <span className="absolute top-1 right-1 sm:right-2 min-w-[16px] h-[16px] bg-amber-400 text-[#090B14] border border-black text-[9px] font-mono font-bold flex items-center justify-center">
                  {tutorialBadge}
                </span>
              )}
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-300' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
        </div>
      </nav>

      {/* HOME CUSTOMIZATION MODAL (Featured Rider & Background Theme) */}
      {showCustomizeModal && (
        <div className="fixed inset-0 z-[70] bg-black/78 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pl-safe pr-safe">
          <div className="w-full max-w-2xl max-h-[calc(100dvh-1rem)] flex flex-col bg-[#0A1120] border-2 border-cyan-400/60 shadow-[0_20px_60px_rgba(0,0,0,0.85)] overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 bg-[#0E1A30] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Palette className="w-4 h-4 text-cyan-300 shrink-0" />
                <h2
                  className="text-sm sm:text-base font-bold text-amber-300 truncate"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  ปรับแต่งหน้าแรก · RIDER COMMAND CENTER
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setShowCustomizeModal(false);
                }}
                className="min-h-[34px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>ปิด</span>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-white/10 bg-[#070D19] shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setCustomizeTab('THEME');
                }}
                className={`flex-1 min-h-[42px] text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  customizeTab === 'THEME'
                    ? 'border-cyan-400 text-cyan-200 bg-cyan-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                ฉากหลังศูนย์บัญชาการ
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setCustomizeTab('RIDER');
                }}
                className={`flex-1 min-h-[42px] text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  customizeTab === 'RIDER'
                    ? 'border-amber-400 text-amber-200 bg-amber-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                ไรเดอร์ประจำตำแหน่งกลาง
              </button>
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto flex-1">
              {customizeTab === 'THEME' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {HOME_THEMES.map((theme) => {
                    const active = theme.id === activeThemeId;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          soundFx.buff('ui');
                          onUpdateHomeCustomization({ themeId: theme.id });
                        }}
                        className={`text-left border-2 overflow-hidden transition-all cursor-pointer ${
                          active
                            ? 'border-cyan-300 shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                            : 'border-white/15 hover:border-white/40'
                        }`}
                      >
                        <div
                          className="relative aspect-video w-full overflow-hidden"
                          style={{ background: theme.fallbackGradient }}
                        >
                          <img
                            src={theme.image}
                            alt={theme.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {active && (
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-cyan-400 text-[#040914] text-[9px] font-mono font-bold">
                              ใช้งานอยู่
                            </span>
                          )}
                        </div>
                        <div className="p-2.5 bg-[#0D1628]">
                          <div className="text-xs font-bold text-white">{theme.name}</div>
                          <div className="text-[10.5px] text-slate-400 mt-0.5">{theme.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                    <span>เลือกเฉพาะไรเดอร์ที่ปลดล็อกแล้วเพื่อยืนเด่นบนแท่นกลาง</span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        onUpdateHomeCustomization({ featuredRiderId: null });
                      }}
                      className={`px-2.5 py-1 border text-[11px] font-bold cursor-pointer ${
                        !save.homeCustomization?.featuredRiderId
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-white/15 text-slate-300 hover:border-white/40'
                      }`}
                    >
                      ใช้หัวหน้าทีมอัตโนมัติ
                    </button>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {customizableRiders.map((char) => {
                      const unlocked = Boolean(save.heroes[char.id]?.unlocked);
                      const isFeatured = save.homeCustomization?.featuredRiderId === char.id;
                      return (
                        <button
                          key={char.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            if (!unlocked) return;
                            soundFx.sparkle();
                            onUpdateHomeCustomization({ featuredRiderId: char.id });
                          }}
                          className={`relative p-2 border flex flex-col items-center gap-1 transition-all ${
                            !unlocked
                              ? 'border-white/10 bg-[#070B16] opacity-45 grayscale cursor-not-allowed'
                              : isFeatured
                                ? 'border-amber-300 bg-amber-500/15 shadow-[0_0_16px_rgba(251,191,36,0.28)] cursor-pointer'
                                : 'border-white/15 bg-[#0D1628] hover:border-cyan-300/70 cursor-pointer'
                          }`}
                        >
                          {!unlocked && (
                            <span className="absolute top-1 right-1 text-slate-400">
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          )}
                          {isFeatured && (
                            <span className="absolute top-1 left-1 px-1 bg-amber-400 text-[#090B14] text-[8px] font-mono font-bold">
                              หลัก
                            </span>
                          )}
                          <PixelSprite
                            character={char}
                            mode="FULL_BODY"
                            anim="IDLE"
                            size={52}
                            customImageUrl={save.heroes[char.id]?.customFullBodyImage}
                          />
                          <div className="text-[10px] font-bold text-white truncate w-full text-center">
                            {char.name.replace('Kamen Rider ', '')}
                          </div>
                          <div
                            className={`text-[9px] font-mono font-bold ${
                              RARITY_COLORS[char.rarity].text
                            }`}
                          >
                            {char.rarity}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

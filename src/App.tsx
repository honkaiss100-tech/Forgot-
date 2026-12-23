import React, { useEffect, useState } from 'react';
import { Backpack, BookOpen, ClipboardCheck, Compass, Gift, HelpCircle, Home, Lock, LogOut, MonitorSmartphone, MoreHorizontal, Plus, RotateCcw, Settings, Shield, SlidersHorizontal, Smartphone, Sparkles, Store, Swords, Ticket, Trophy, Users, Volume2, VolumeX, X } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { isFirestoreOfflineError } from './firebase';
import { AuthModal } from './components/AuthModal';
import { BattleView } from './components/BattleView';
import { CodexView } from './components/CodexView';
import { FriendsAndProfileModal, FriendsProfileTab } from './components/FriendsAndProfileModal';
import { GraphicsSettingsModal } from './components/GraphicsSettingsModal';
import { HeroesView } from './components/HeroesView';
import { HomeLobbyView } from './components/HomeLobbyView';
import { InventoryView } from './components/InventoryView';
import { ItemIcon } from './components/ItemIcon';
import { LandscapeGuard } from './components/LandscapeGuard';
import { ModeBattleConfig, ModeBattleModal, RivalRiderEnemy } from './components/ModeBattleModal';
import { MissionsModal } from './components/MissionsModal';
import { ModesHubView } from './components/ModesHubView';
import { MutekiHenshinCutscene } from './components/MutekiHenshinCutscene';
import { MythicEventView } from './components/MythicEventView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnlineLeaderboardModal } from './components/OnlineLeaderboardModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PixelSprite } from './components/PixelSprite';
import { RedeemCodeModal } from './components/RedeemCodeModal';
import { RiderGemFarmingModal } from './components/RiderGemFarmingModal';
import { SceneTransition, SceneTransitionConfig, SceneTransitionVariant } from './components/SceneTransition';
import { ShopView } from './components/ShopView';
import { SoundSettingsModal } from './components/SoundSettingsModal';
import { getRookieRoadmap, GuideTargetPanel, StarterGuideModal } from './components/StarterGuideModal';
import { SummonView } from './components/SummonView';
import { TeamView } from './components/TeamView';
import { TitleScreen } from './components/TitleScreen';
import { CHARACTER_MAP, CHARACTERS } from './data/characters';
import { HEISEI_RIDER_EMBLEMS } from './data/heiseiRiderEmblems';
import { ARENA_COSMETICS, getArenaLeague } from './data/modesData';
import { MODE_UNLOCK_MAP, MODE_UNLOCKS } from './data/modeUnlocks';
import { MYTHIC_EVENT_ASSETS, MythicEventStage } from './data/mythicEventData';
import {
  isCharLocked,
  isRelicSetLocked,
  isWishBannerLocked,
  MYTHIC_EVENT_DISABLED,
} from './data/contentLocks';
import { STAGE_BACKGROUNDS } from './data/stageBackgrounds';
import {
  autoPickBestRelicsForHero,
  getRelicMultiUpgradeCost,
  getRelicSalvageRewards,
  normalizeRelicItem,
  synthesizeRelic,
  upgradeRelicToLevel,
} from './data/relics';
import {
  CommanderProfileState,
  EquipSlot,
  EquipmentItem,
  GameModeId,
  GraphicsSettings,
  HomeCustomizationState,
  MythicEventProgressState,
  PlayerSaveState,
  RelicSetId,
  RelicStatKey,
  RiderFormMode,
  SoundSettings,
  SpriteMode,
  WishBannerId,
} from './types/game';
import {
  IDLE_MIN_CLAIM_SEC,
  calculateIdleRewards,
  computeHeroStats,
  createInitialSaveState,
  expNeededForLevel,
  getAccountStorageKey,
  getCommanderProgress,
  getEffectiveCommanderExp,
  loadSaveState,
  persistSaveState,
  rollGachaPull,
} from './utils/gameLogic';
import { getTotalClaimableMissionsCount, incrementMissionProgress } from './utils/missionsLogic';
import {
  advancePatrolProgress,
  CAPSULE_EXCHANGE_AMOUNT,
  CAPSULE_EXCHANGE_DAILY_LIMIT,
  CAPSULE_EXCHANGE_GEM_COST,
  executeSingleInstantPatrol,
  getTodayDateKey,
  ITEM_ICON_CAPSULE,
  ITEM_ICON_GEM,
  normalizePatrolState,
} from './utils/patrolFarming';
import {
  completeGoogleRedirectResult,
  getSavedGuestPreference,
  loadCloudSave,
  setSavedGuestPreference,
  subscribeToAuth,
  syncCloudSave,
  userToAuthSession,
} from './services/authService';
import { fetchFriendsOverview } from './services/friendService';
import {
  OnlineLeaderboardCategory,
  OnlinePlayerSnapshot,
  clearOnlineCaches,
  syncOnlinePlayerSnapshot,
} from './services/onlineService';
import {
  applyGraphicsSettings,
  getCurrentGraphicsSettings,
  getQualityLabelThai,
  normalizeGraphicsSettings,
} from './utils/graphicsSettings';
import { getConflictingTeamHeroId, sanitizeTeamMutualExclusion } from './utils/mutekiUnlock';
import { useKeepScreenAwake } from './utils/screenWakeLock';
import { normalizeSoundSettings, soundFx } from './utils/soundFx';

import { ShopCategoryId } from './types/shop';

type GamePanel = 'HOME' | 'BATTLE' | 'MODES' | 'HEROES' | 'TEAM' | 'INVENTORY' | 'SUMMON' | 'SHOP' | 'CODEX';

const DOCK_ITEMS: Array<{
  id: GamePanel;
  label: string;
  bg: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'HOME', label: 'HOME', bg: 'bg-gradient-to-b from-cyan-500 to-blue-800', icon: Home },
  { id: 'BATTLE', label: 'PLAY', bg: 'bg-gradient-to-b from-orange-500 to-red-700', icon: Swords },
  { id: 'MODES', label: 'MODES', bg: 'bg-gradient-to-b from-violet-500 to-purple-800', icon: Compass },
  { id: 'HEROES', label: 'HEROES', bg: 'bg-gradient-to-b from-indigo-500 to-indigo-800', icon: Shield },
  { id: 'TEAM', label: 'TEAM', bg: 'bg-gradient-to-b from-emerald-500 to-teal-800', icon: Users },
  { id: 'INVENTORY', label: 'BAG', bg: 'bg-gradient-to-b from-amber-600 to-stone-800', icon: Backpack },
  { id: 'SUMMON', label: 'SUMMON', bg: 'bg-gradient-to-b from-pink-500 to-rose-800', icon: Sparkles },
  { id: 'SHOP', label: 'SHOP', bg: 'bg-gradient-to-b from-sky-500 to-blue-900', icon: Store },
  { id: 'CODEX', label: 'CODEX', bg: 'bg-gradient-to-b from-cyan-600 to-slate-800', icon: BookOpen },
];

type MenuSpaceId = Exclude<GamePanel, 'BATTLE' | 'HOME'>;

const MENU_SPACE_META: Record<
  MenuSpaceId,
  {
    title: string;
    subtitle: string;
    transitionSubtitle: string;
    accentText: string;
    iconBg: string;
    backgroundImage: string;
    backgroundColor: string;
  }
> = {
  HEROES: {
    title: 'ตัวละครไรเดอร์ · HEROES',
    subtitle: 'อัปเลเวล · วิวัฒนาการ · สวมใส่อุปกรณ์ & เปลี่ยนร่าง',
    transitionSubtitle: 'RIDER BARRACKS · HEROES',
    accentText: 'text-amber-300',
    iconBg: 'from-indigo-500 to-blue-700',
    backgroundColor: '#0A0F1D',
    backgroundImage: [
      'radial-gradient(ellipse at 20% 20%, rgba(99, 102, 241, 0.22), transparent 52%)',
      'radial-gradient(ellipse at 82% 78%, rgba(245, 158, 11, 0.14), transparent 48%)',
      'linear-gradient(160deg, #0D1426 0%, #090D18 58%, #070A12 100%)',
    ].join(', '),
  },
  TEAM: {
    title: 'จัดทีมต่อสู้ · PARTY SETUP',
    subtitle: 'จัดวางตำแหน่ง 4 สมาชิกและกลยุทธ์ธาตุ',
    transitionSubtitle: 'TACTICAL FORMATION · TEAM',
    accentText: 'text-emerald-300',
    iconBg: 'from-emerald-500 to-teal-700',
    backgroundColor: '#081218',
    backgroundImage: [
      'radial-gradient(ellipse at 25% 18%, rgba(16, 185, 129, 0.2), transparent 52%)',
      'radial-gradient(ellipse at 80% 80%, rgba(56, 189, 248, 0.14), transparent 50%)',
      'linear-gradient(165deg, #0A1820 0%, #081018 58%, #060B11 100%)',
    ].join(', '),
  },
  INVENTORY: {
    title: 'คลังอุปกรณ์ · RIDER ARMORY',
    subtitle: 'จัดการอุปกรณ์ไรเดอร์ วัสดุ และหลอมเข็มขัดใน Belt Forge',
    transitionSubtitle: 'RIDER ARMORY · INVENTORY',
    accentText: 'text-amber-300',
    iconBg: 'from-amber-500 to-orange-700',
    backgroundColor: '#100E18',
    backgroundImage: [
      'radial-gradient(ellipse at 22% 18%, rgba(245, 158, 11, 0.18), transparent 52%)',
      'radial-gradient(ellipse at 78% 82%, rgba(168, 85, 247, 0.14), transparent 50%)',
      'linear-gradient(165deg, #161220 0%, #0E0D17 58%, #080910 100%)',
    ].join(', '),
  },
  SUMMON: {
    title: 'อัญเชิญไรเดอร์ · SUMMON',
    subtitle: 'เรียกมาสค์ไรเดอร์แห่งห้วงมิติเข้าร่วมทีม',
    transitionSubtitle: 'RIDER SUMMON · BANNER',
    accentText: 'text-sky-200',
    iconBg: 'from-sky-400 to-indigo-600',
    backgroundColor: '#0A1329',
    backgroundImage: [
      'radial-gradient(ellipse at 65% 28%, rgba(56, 189, 248, 0.25), transparent 54%)',
      'radial-gradient(ellipse at 24% 75%, rgba(99, 102, 241, 0.22), transparent 52%)',
      'radial-gradient(ellipse at 85% 85%, rgba(250, 204, 21, 0.12), transparent 45%)',
      'linear-gradient(170deg, #132245 0%, #0C1530 52%, #070C1B 100%)',
    ].join(', '),
  },
  MODES: {
    title: 'โหมดการเล่น · GAME MODES',
    subtitle: 'เนื้อเรื่อง ดันเจี้ยนอุปกรณ์ บอสรายสัปดาห์ & Rider Chess',
    transitionSubtitle: 'PIXEL RIDER · GAME MODES',
    accentText: 'text-violet-300',
    iconBg: 'from-violet-500 to-purple-700',
    backgroundColor: '#0D0B1D',
    backgroundImage: [
      'radial-gradient(ellipse at 25% 18%, rgba(139, 92, 246, 0.24), transparent 52%)',
      'radial-gradient(ellipse at 82% 80%, rgba(236, 72, 153, 0.15), transparent 50%)',
      'linear-gradient(165deg, #130F28 0%, #0B0A1B 58%, #070812 100%)',
    ].join(', '),
  },
  SHOP: {
    title: 'ศูนย์จัดหาเสบียง · RIDER SUPPLY CENTER',
    subtitle: 'หน้าร้านค้าตัวอย่าง V1.0 · ระบบเติมเงินจริงยังไม่เปิดให้บริการ',
    transitionSubtitle: 'RIDER SUPPLY CENTER · SHOP',
    accentText: 'text-amber-300',
    iconBg: 'from-sky-500 to-blue-800',
    backgroundColor: '#050C1A',
    backgroundImage: [
      'radial-gradient(ellipse at 18% 16%, rgba(56, 189, 248, 0.18), transparent 50%)',
      'radial-gradient(ellipse at 82% 84%, rgba(234, 179, 8, 0.12), transparent 48%)',
      'linear-gradient(160deg, #071226 0%, #050B18 58%, #040812 100%)',
    ].join(', '),
  },
  CODEX: {
    title: 'สารานุกรม · CODEX ENCYCLOPEDIA',
    subtitle: 'คลังข้อมูลมาสค์ไรเดอร์ อสูร บอส และตำนานประจำโลก',
    transitionSubtitle: 'CODEX ENCYCLOPEDIA',
    accentText: 'text-cyan-300',
    iconBg: 'from-cyan-500 to-sky-700',
    backgroundColor: '#08121B',
    backgroundImage: [
      'radial-gradient(ellipse at 25% 18%, rgba(34, 211, 238, 0.2), transparent 52%)',
      'radial-gradient(ellipse at 80% 80%, rgba(59, 130, 246, 0.14), transparent 50%)',
      'linear-gradient(165deg, #0B1926 0%, #08111B 58%, #060B12 100%)',
    ].join(', '),
  },
};

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState<boolean>(() => getSavedGuestPreference());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'IDLE' | 'SYNCING' | 'SYNCED' | 'LOCAL_ONLY' | 'ERROR'>('IDLE');
  const [syncError, setSyncError] = useState<string | null>(null);
  const skipNextCloudSyncRef = React.useRef(true);

  const authSession = userToAuthSession(firebaseUser, guestMode);
  const activeStorageKey = getAccountStorageKey(firebaseUser?.uid);

  const [save, setSave] = useState<PlayerSaveState>(() => loadSaveState());
  const [screen, setScreen] = useState<'TITLE' | 'GAME'>('TITLE');
  useKeepScreenAwake(true);
  const [activePanel, setActivePanel] = useState<GamePanel>('HOME');
  const [initialModeView, setInitialModeView] = useState<GameModeId | 'OVERVIEW'>('OVERVIEW');
  const [initialSummonBanner, setInitialSummonBanner] = useState<WishBannerId>(() =>
    save.tutorialStep === 'NEED_SUMMON' ? 'STANDARD' : MYTHIC_EVENT_DISABLED ? 'EVENT_1' : 'MYTHIC'
  );
  const [initialShopCategory, setInitialShopCategory] = useState<ShopCategoryId | undefined>(undefined);
  const [activeModeBattle, setActiveModeBattle] = useState<ModeBattleConfig | null>(null);
  const [showMoreModal, setShowMoreModal] = useState(false);
  const [showMissionsModal, setShowMissionsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showMythicEventModal, setShowMythicEventModal] = useState(false);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showMoreGuide, setShowMoreGuide] = useState(false);
  const [confirmResetMore, setConfirmResetMore] = useState(false);
  const [idleNotice, setIdleNotice] = useState<string | null>(null);
  const [showInfiniteDetails, setShowInfiniteDetails] = useState(false);
  const [hoverInfiniteBtn, setHoverInfiniteBtn] = useState(false);
  const [showMutekiHenshin, setShowMutekiHenshin] = useState(false);
  const [showSoundSettings, setShowSoundSettings] = useState(false);
  const [showGraphicsSettings, setShowGraphicsSettings] = useState(false);
  const [showStarterGuide, setShowStarterGuide] = useState(false);
  const [showOnlineLeaderboard, setShowOnlineLeaderboard] = useState(false);
  const [leaderboardCategory, setLeaderboardCategory] = useState<OnlineLeaderboardCategory>('ARENA');
  const [showFriendsProfileModal, setShowFriendsProfileModal] = useState(false);
  const [friendsProfileTab, setFriendsProfileTab] = useState<FriendsProfileTab>('FRIENDS');
  const [pendingFriendRequestCount, setPendingFriendRequestCount] = useState(0);
  const [showPatrolModal, setShowPatrolModal] = useState(false);
  const [patrolNowTs, setPatrolNowTs] = useState(() => Date.now());
  const offlinePatrolKeyRef = React.useRef<string>('');
  const autoShownWelcomeRef = React.useRef(false);
  const [focusHeroId, setFocusHeroId] = useState<string | null>(null);
  const [sceneTransition, setSceneTransition] = useState<SceneTransitionConfig | null>(null);
  const transitionSeqRef = React.useRef(0);
  const transitionActiveRef = React.useRef(false);
  const transitionMidpointActionRef = React.useRef<(() => void) | null>(null);
  const [idleStageTransition, setIdleStageTransition] = useState<SceneTransitionConfig | null>(null);
  const idleTransitionSeqRef = React.useRef(0);
  const idleTransitionMidpointActionRef = React.useRef<(() => void) | null>(null);
  const isOverlayOpenRef = React.useRef(false);
  const latestSaveRef = React.useRef(save);
  const latestStorageKeyRef = React.useRef(activeStorageKey);
  const saveDirtyRef = React.useRef(false);
  latestSaveRef.current = save;
  latestStorageKeyRef.current = activeStorageKey;

  const triggerSceneTransition = React.useCallback(
    (
      options: {
        subtitle?: string;
        title?: string;
        durationMs?: number;
        startRiderIndex?: number;
        playSound?: boolean;
        variant?: SceneTransitionVariant;
        showReadyBanner?: boolean;
        readyText?: string;
        forcePreview?: boolean;
      },
      onSwapScene: () => void
    ) => {
      if (transitionActiveRef.current) return;
      if (!options.forcePreview && getCurrentGraphicsSettings().transitionMode === 'OFF') {
        onSwapScene();
        return;
      }
      transitionActiveRef.current = true;
      const seq = ++transitionSeqRef.current;
      transitionMidpointActionRef.current = onSwapScene;
      if (options.playSound !== false) {
        soundFx.transitionCue();
      }
      setSceneTransition({
        id: seq,
        title: options.title || 'LOADING...',
        subtitle: options.subtitle,
        durationMs: options.durationMs ?? 1280,
        startRiderIndex: options.startRiderIndex ?? 0,
        variant: options.variant ?? 'LOADING',
        showReadyBanner: options.showReadyBanner,
        readyText: options.readyText,
        forcePreview: options.forcePreview,
      });
    },
    []
  );

  const handleTransitionToStage = React.useCallback(
    (subtitle: string, applyStage: () => void) => {
      if (getCurrentGraphicsSettings().transitionMode === 'OFF') {
        applyStage();
        return;
      }
      // If a previous idle stage transition hasn't swapped yet, apply it so no floor advance is lost
      const pendingAction = idleTransitionMidpointActionRef.current;
      if (pendingAction) {
        idleTransitionMidpointActionRef.current = null;
        pendingAction();
      }
      const seq = ++idleTransitionSeqRef.current;
      idleTransitionMidpointActionRef.current = applyStage;
      if (!isOverlayOpenRef.current) {
        soundFx.transitionCue();
      }
      setIdleStageTransition({
        id: seq,
        title: 'LOADING...',
        subtitle,
        durationMs: 2550,
        variant: 'STAGE',
        showReadyBanner: true,
      });
    },
    []
  );

  const effectiveSoundSettings = normalizeSoundSettings(save.soundSettings, save.soundEnabled);
  const effectiveGraphicsSettings = normalizeGraphicsSettings(save.graphicsSettings);

  const handleUpdateGraphicsSettings = (nextSettings: GraphicsSettings) => {
    const normalized = normalizeGraphicsSettings(nextSettings);
    applyGraphicsSettings(normalized);
    setSave((prev) => ({
      ...prev,
      graphicsSettings: normalized,
    }));
  };

  const handlePreviewTransition = () => {
    setShowGraphicsSettings(false);
    triggerSceneTransition(
      {
        subtitle: 'STAGE TRANSITION · PREVIEW',
        durationMs: 2700,
        variant: 'STAGE',
        showReadyBanner: true,
        readyText: 'READY / GO!',
        forcePreview: true,
      },
      () => {}
    );
  };

  const handleUpdateSoundSettings = (nextSettings: SoundSettings) => {
    const normalized = normalizeSoundSettings(nextSettings, nextSettings.masterEnabled);
    soundFx.applySettings(normalized);
    setSave((prev) => ({
      ...prev,
      soundEnabled: normalized.masterEnabled && normalized.masterVolume > 0,
      soundSettings: normalized,
    }));
  };

  const handleToggleMasterSound = () => {
    const cur = normalizeSoundSettings(save.soundSettings, save.soundEnabled);
    const nextEnabled = !(cur.masterEnabled && cur.masterVolume > 0);
    const nextSettings: SoundSettings = {
      ...cur,
      masterEnabled: nextEnabled,
      masterVolume: nextEnabled && cur.masterVolume <= 0 ? 0.85 : cur.masterVolume,
    };
    handleUpdateSoundSettings(nextSettings);
    if (nextEnabled) {
      window.setTimeout(() => soundFx.tap(), 15);
    }
  };

  const commanderProgress = getCommanderProgress(save);
  const commanderLevel = commanderProgress.level;
  const patrolState = normalizePatrolState(save.patrol, commanderLevel, patrolNowTs);
  const rookieRoadmap = getRookieRoadmap(save);
  const modeTut = save.modeTutorials;
  const isModeAlertOpen = Boolean(modeTut?.activeMode && modeTut.phase === 'ALERT_UNLOCK');
  const isModeGuideLocked = Boolean(modeTut?.activeMode && modeTut.phase === 'GUIDE_INSIDE');
  const isRookieSummonLocked = save.tutorialStep === 'NEED_SUMMON';
  const isRookieTeamLocked = save.tutorialStep === 'NEED_TEAM';
  const isRookieTutorialLocked = isRookieSummonLocked || isRookieTeamLocked;
  const rookieAllowedPanel: GamePanel | null = isRookieSummonLocked
    ? 'SUMMON'
    : isRookieTeamLocked
      ? 'TEAM'
      : null;

  // Offline patrol catch-up once per account load
  useEffect(() => {
    if (screen !== 'GAME') return;
    if (offlinePatrolKeyRef.current === activeStorageKey) return;
    offlinePatrolKeyRef.current = activeStorageKey;
    const now = Date.now();
    const res = advancePatrolProgress(latestSaveRef.current, commanderLevel, now, {
      markOfflineReport: true,
    });
    if (res.changed) {
      setSave(res.nextSave);
      if (res.runsExecuted > 0 && res.report) {
        setShowPatrolModal(true);
      }
    }
  }, [screen, activeStorageKey, commanderLevel]);

  // Live 1s patrol ticker (capsule regen + completing patrol cycles without forcing full-app re-renders)
  useEffect(() => {
    if (screen !== 'GAME') return;
    const id = window.setInterval(() => {
      const now = Date.now();
      const curSave = latestSaveRef.current;
      const curCmdLv = getCommanderProgress(curSave).level;
      const tick = advancePatrolProgress(curSave, curCmdLv, now, { markOfflineReport: false });
      if (tick.changed) {
        setSave(tick.nextSave);
        setPatrolNowTs(now);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen]);

  const handleSelectPatrolStage = (stageId: string) => {
    const now = Date.now();
    setSave((prev) => ({
      ...prev,
      patrol: {
        ...normalizePatrolState(prev.patrol, getCommanderProgress(prev).level, now),
        selectedStageId: stageId,
      },
    }));
  };

  const handleTogglePatrol = () => {
    const now = Date.now();
    setSave((prev) => {
      const cur = normalizePatrolState(prev.patrol, getCommanderProgress(prev).level, now);
      if (cur.isPatrolling) {
        return {
          ...prev,
          patrol: { ...cur, isPatrolling: false, patrolStartedAt: null, lastPatrolTickAt: null },
        };
      }
      const hasTeam = prev.teamIds.some((id) => Boolean(id && prev.heroes[id]?.unlocked));
      if (!hasTeam || cur.energyCapsules <= 0) return prev;
      return {
        ...prev,
        patrol: {
          ...cur,
          isPatrolling: true,
          patrolStartedAt: now,
          lastPatrolTickAt: now,
        },
      };
    });
  };

  const handleExchangeCapsules = () => {
    const now = Date.now();
    setSave((prev) => {
      const cur = normalizePatrolState(prev.patrol, getCommanderProgress(prev).level, now);
      if (prev.gems < CAPSULE_EXCHANGE_GEM_COST) return prev;
      if (cur.capsuleExchangesToday >= CAPSULE_EXCHANGE_DAILY_LIMIT) return prev;
      return {
        ...prev,
        gems: prev.gems - CAPSULE_EXCHANGE_GEM_COST,
        patrol: {
          ...cur,
          energyCapsules: cur.energyCapsules + CAPSULE_EXCHANGE_AMOUNT,
          capsuleExchangesToday: cur.capsuleExchangesToday + 1,
          lastExchangeDate: getTodayDateKey(now),
        },
      };
    });
  };

  const handleRunSinglePatrol = () => {
    const now = Date.now();
    const res = executeSingleInstantPatrol(latestSaveRef.current, commanderLevel, now);
    if (res.changed) {
      setSave(res.nextSave);
      setPatrolNowTs(now);
    }
    return res.report;
  };

  const handleDismissOfflineReport = () => {
    const now = Date.now();
    setSave((prev) => ({
      ...prev,
      patrol: {
        ...normalizePatrolState(prev.patrol, getCommanderProgress(prev).level, now),
        pendingOfflineReport: null,
      },
    }));
  };

  useEffect(() => {
    if (screen !== 'GAME' || autoShownWelcomeRef.current) return;
    if (isModeAlertOpen || isModeGuideLocked) return;
    const unlockedCount = Object.values(save.heroes).filter((h) => h.unlocked).length;
    if (save.totalBattlesWon === 0 && unlockedCount === 0) {
      autoShownWelcomeRef.current = true;
      try {
        const seen = window.localStorage.getItem('pixel_rider_seen_welcome_v1');
        if (seen !== '1') {
          window.localStorage.setItem('pixel_rider_seen_welcome_v1', '1');
          const timer = window.setTimeout(() => setShowStarterGuide(true), 450);
          return () => window.clearTimeout(timer);
        }
      } catch {
        // Ignore storage access errors
      }
    }
  }, [screen, save.totalBattlesWon, save.heroes, isModeAlertOpen, isModeGuideLocked]);

  useEffect(() => {
    let active = true;
    void completeGoogleRedirectResult();
    const unsubscribe = subscribeToAuth(async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      setAuthReady(true);
      skipNextCloudSyncRef.current = true;
      setSyncError(null);
      clearOnlineCaches();

      if (user) {
        const accountKey = getAccountStorageKey(user.uid);
        let hasAccountLocal = false;
        try {
          hasAccountLocal =
            typeof window !== 'undefined' && Boolean(window.localStorage.getItem(accountKey));
        } catch {
          hasAccountLocal = false;
        }
        const baseLocal = hasAccountLocal
          ? loadSaveState(accountKey)
          : loadSaveState(getAccountStorageKey(null));

        if (user.emailVerified) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setSyncStatus('ERROR');
            setSyncError('ไม่สามารถเชื่อมต่อคลาวด์ได้ชั่วคราว (กำลังใช้เซฟในเครื่อง)');
          } else {
            try {
              setSyncStatus('SYNCING');
              const cloudSave = await loadCloudSave(user.uid);
              if (!active) return;
              const resolvedSave = cloudSave
                ? cloudSave
                : baseLocal.playerName === 'Commander' && user.displayName
                  ? { ...baseLocal, playerName: user.displayName.slice(0, 64) }
                  : baseLocal;

              setSave(resolvedSave);
              persistSaveState(resolvedSave, accountKey);

              const session = userToAuthSession(user, false);
              if (!cloudSave) {
                await syncCloudSave(session, resolvedSave);
              }
              await syncOnlinePlayerSnapshot(session, resolvedSave, true);
              void fetchFriendsOverview(user.uid)
                .then((ov) => {
                  if (active) setPendingFriendRequestCount(ov.incomingRequests.length);
                })
                .catch(() => {});
              if (active) setSyncStatus('SYNCED');
              return;
            } catch (err) {
              if (active) {
                setSyncStatus('ERROR');
                setSyncError(
                  isFirestoreOfflineError(err)
                    ? 'ไม่สามารถเชื่อมต่อคลาวด์ได้ชั่วคราว (กำลังใช้เซฟในเครื่อง)'
                    : err instanceof Error
                      ? err.message
                      : 'ไม่สามารถซิงค์คลาวด์ได้'
                );
              }
            }
          }
        } else {
          setSyncStatus('LOCAL_ONLY');
        }
        setSave(baseLocal);
        persistSaveState(baseLocal, accountKey);
      } else {
        setSyncStatus('LOCAL_ONLY');
        setPendingFriendRequestCount(0);
        setSave(loadSaveState(getAccountStorageKey(null)));
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Apply sound settings only when audio preferences actually change (avoids spamming BGM sync every save tick)
  useEffect(() => {
    soundFx.applySettings(effectiveSoundSettings);
  }, [
    effectiveSoundSettings.masterEnabled,
    effectiveSoundSettings.masterVolume,
    effectiveSoundSettings.bgmVolume,
    effectiveSoundSettings.bgmTrackMode,
    effectiveSoundSettings.uiVolume,
    effectiveSoundSettings.sfxVolume,
    effectiveSoundSettings.ultimateVolume,
    effectiveSoundSettings.ultimateAudioMode,
  ]);

  // Keep arcade BGM scene synchronized with current screen, active modal battle, or menu panel
  useEffect(() => {
    if (screen === 'TITLE') {
      soundFx.setBgmScene('title');
      return;
    }
    if (showMythicEventModal) {
      soundFx.setBgmScene('event');
      return;
    }
    if (activeModeBattle) {
      const isBossMode = Boolean(
        activeModeBattle.isRaid || /boss|raid|lord|titan|king/i.test(activeModeBattle.stageTitle)
      );
      soundFx.setBgmScene(isBossMode ? 'boss' : 'battle');
      return;
    }
    if (activePanel !== 'BATTLE') {
      soundFx.setBgmScene('menu');
      return;
    }
    soundFx.setBgmScene((save.infiniteFloor || 1) % 3 === 0 ? 'boss' : 'battle');
  }, [screen, showMythicEventModal, activeModeBattle, activePanel, save.infiniteFloor]);

  // Debounce localStorage JSON serialization for mobile smoothness
  useEffect(() => {
    saveDirtyRef.current = true;
    const timer = window.setTimeout(() => {
      if (!saveDirtyRef.current) return;
      saveDirtyRef.current = false;
      persistSaveState(latestSaveRef.current, latestStorageKeyRef.current);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [save, activeStorageKey]);

  // Flush any pending save immediately if the user backgrounds or closes the tab/PWA
  useEffect(() => {
    const flushPendingSave = () => {
      if (!saveDirtyRef.current) return;
      saveDirtyRef.current = false;
      persistSaveState(latestSaveRef.current, latestStorageKeyRef.current);
    };
    const onVisibilityChange = () => {
      if (document.hidden) flushPendingSave();
    };
    window.addEventListener('pagehide', flushPendingSave);
    window.addEventListener('beforeunload', flushPendingSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushPendingSave);
      window.removeEventListener('beforeunload', flushPendingSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushPendingSave();
    };
  }, []);

  // Sync graphics attributes onto <html> only when a graphics field actually changes
  useEffect(() => {
    applyGraphicsSettings({
      quality: effectiveGraphicsSettings.quality,
      fpsCap: effectiveGraphicsSettings.fpsCap,
      transitionMode: effectiveGraphicsSettings.transitionMode,
      blurAndGlow: effectiveGraphicsSettings.blurAndGlow,
      screenShake: effectiveGraphicsSettings.screenShake,
      battleVfx: effectiveGraphicsSettings.battleVfx,
      parallax: effectiveGraphicsSettings.parallax,
    });
  }, [
    effectiveGraphicsSettings.quality,
    effectiveGraphicsSettings.fpsCap,
    effectiveGraphicsSettings.transitionMode,
    effectiveGraphicsSettings.blurAndGlow,
    effectiveGraphicsSettings.screenShake,
    effectiveGraphicsSettings.battleVfx,
    effectiveGraphicsSettings.parallax,
  ]);

  // Lazily preload the 20 Heisei Rider emblems while idle so the original loading screen renders without flicker
  useEffect(() => {
    const preload = () => {
      HEISEI_RIDER_EMBLEMS.forEach((emblem) => {
        const img = new Image();
        img.src = emblem.iconUrl;
      });
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(preload, { timeout: 2000 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preload, 800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!authReady || authSession.mode !== 'FIREBASE' || !authSession.emailVerified) return;
    if (skipNextCloudSyncRef.current) {
      skipNextCloudSyncRef.current = false;
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const timer = window.setTimeout(async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      try {
        setSyncStatus('SYNCING');
        setSyncError(null);
        const res = await syncCloudSave(authSession, save);
        await syncOnlinePlayerSnapshot(authSession, save);
        setSyncStatus(res === 'SYNCED' ? 'SYNCED' : 'LOCAL_ONLY');
      } catch (err) {
        setSyncStatus('ERROR');
        setSyncError(
          isFirestoreOfflineError(err)
            ? 'ไม่สามารถเชื่อมต่อคลาวด์ได้ชั่วคราว (กำลังใช้เซฟในเครื่อง)'
            : err instanceof Error
              ? err.message
              : 'ไม่สามารถซิงค์คลาวด์ได้'
        );
      }
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [save, authReady, authSession.mode, authSession.uid, authSession.emailVerified]);

  // Auto-trigger forced tutorial the moment Commander Level reaches a locked mode requirement
  // Wait until the player completes the rookie tutorial AND finishes at least one battle so they aren't interrupted during team setup.
  useEffect(() => {
    if (screen !== 'GAME' || save.tutorialStep !== 'DONE' || activeModeBattle !== null) return;
    if (save.totalBattlesWon === 0 && (save.infiniteBestFloor || 0) === 0) return;
    if (modeTut?.activeMode) return;
    const completed = modeTut?.completedModes || [];
    const nextUnlock = MODE_UNLOCKS.find(
      (m) => commanderLevel >= m.requiredLevel && !completed.includes(m.id)
    );
    if (!nextUnlock) return;

    soundFx.buff();
    setSave((prev) => {
      if (prev.modeTutorials?.activeMode) return prev;
      const curCompleted = prev.modeTutorials?.completedModes || [];
      if (curCompleted.includes(nextUnlock.id)) return prev;
      return {
        ...prev,
        modeTutorials: {
          completedModes: curCompleted,
          activeMode: nextUnlock.id,
          phase: 'ALERT_UNLOCK',
          guideStep: 0,
        },
      };
    });
  }, [
    screen,
    save.tutorialStep,
    save.totalBattlesWon,
    save.infiniteBestFloor,
    activeModeBattle,
    commanderLevel,
    modeTut?.activeMode,
    modeTut?.completedModes,
  ]);

  // Keep player locked inside the unlocked mode's guide until tutorial completes (survives reload)
  useEffect(() => {
    if (screen !== 'GAME' || !isModeGuideLocked || !modeTut?.activeMode) return;
    if (activePanel !== 'MODES') {
      setActivePanel('MODES');
    }
    if (initialModeView !== modeTut.activeMode) {
      setInitialModeView(modeTut.activeMode);
    }
  }, [screen, isModeGuideLocked, modeTut?.activeMode, activePanel, initialModeView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowInfiniteDetails(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleOpenPanel = (panel: GamePanel) => {
    if (isModeAlertOpen) return;
    if (isModeGuideLocked && panel !== 'MODES') return;
    if (isRookieTutorialLocked && rookieAllowedPanel && panel !== rookieAllowedPanel) return;
    soundFx.tap();
    setShowMoreModal(false);
    if (panel === 'SUMMON' && isRookieSummonLocked) {
      setInitialSummonBanner('STANDARD');
    }
    if (panel === 'BATTLE' && activePanel === 'BATTLE') {
      setShowInfiniteDetails((v) => !v);
      return;
    }
    setShowInfiniteDetails(false);

    if (panel === activePanel) return;

    if (!modeTut?.activeMode) {
      const isEnteringInfinite = panel === 'BATTLE';
      const isEnteringHome = panel === 'HOME';
      const subtitle = isEnteringInfinite
        ? `INFINITE ARENA · FLOOR ${save.infiniteFloor || 1}`
        : isEnteringHome
          ? 'RIDER COMMAND CENTER'
          : MENU_SPACE_META[panel].transitionSubtitle;
      const startRiderIndex = isEnteringInfinite || isEnteringHome
        ? 0
        : (['HEROES', 'TEAM', 'INVENTORY', 'SUMMON', 'MODES', 'CODEX'].indexOf(panel) * 3) %
          HEISEI_RIDER_EMBLEMS.length;
      triggerSceneTransition(
        isEnteringInfinite
          ? {
              subtitle,
              durationMs: 2450,
              variant: 'STAGE',
              showReadyBanner: true,
              playSound: false,
            }
          : { subtitle, durationMs: isEnteringHome ? 760 : 820, startRiderIndex, playSound: false },
        () => {
          setActivePanel(panel);
        }
      );
      return;
    }

    setActivePanel(panel);
  };

  const handleEnterForcedModeTutorial = () => {
    if (!modeTut?.activeMode) return;
    const targetMode = modeTut.activeMode;
    soundFx.tap();
    setShowMoreModal(false);
    setShowRedeemModal(false);
    setInitialModeView(targetMode);
    setActivePanel('MODES');
    setSave((prev) => ({
      ...prev,
      modeTutorials: {
        completedModes: prev.modeTutorials?.completedModes || [],
        activeMode: targetMode,
        phase: 'GUIDE_INSIDE',
        guideStep: 0,
      },
    }));
  };

  const handleAdvanceForcedTutorialStep = () => {
    setSave((prev) => {
      if (!prev.modeTutorials?.activeMode) return prev;
      return {
        ...prev,
        modeTutorials: {
          ...prev.modeTutorials,
          guideStep: 1,
        },
      };
    });
  };

  const handleCompleteForcedTutorial = (modeId: GameModeId) => {
    const rewardGems = MODE_UNLOCK_MAP[modeId]?.rewardGems ?? 50;
    setSave((prev) => {
      const prevCompleted = prev.modeTutorials?.completedModes || [];
      const completedModes = prevCompleted.includes(modeId)
        ? prevCompleted
        : [...prevCompleted, modeId];
      return {
        ...prev,
        gems: prev.gems + rewardGems,
        modeTutorials: {
          completedModes,
          activeMode: null,
          phase: 'ALERT_UNLOCK',
          guideStep: 0,
        },
      };
    });
  };

  const handleClaimIdle = () => {
    const check = calculateIdleRewards(save.lastIdleClaimAt, save.clearedStages.length);
    if (check.elapsedSec < IDLE_MIN_CLAIM_SEC) {
      return;
    }
    const now = Date.now();
    let claimed: { gold: number; exp: number } | null = null;
    setSave((prev) => {
      const reward = calculateIdleRewards(prev.lastIdleClaimAt, prev.clearedStages.length);
      if (reward.elapsedSec < IDLE_MIN_CLAIM_SEC) return prev;
      claimed = { gold: reward.gold, exp: reward.exp };
      return {
        ...prev,
        gold: prev.gold + reward.gold,
        expPool: prev.expPool + reward.exp,
        lastIdleClaimAt: now,
      };
    });
    if (claimed) {
      const r = claimed as { gold: number; exp: number };
      soundFx.buff('ui');
      setIdleNotice(`+${r.gold.toLocaleString()} Gold · +${r.exp.toLocaleString()} EXP`);
      window.setTimeout(() => setIdleNotice(null), 2800);
    }
  };

  const handleUpdateHomeCustomization = (patch: Partial<HomeCustomizationState>) => {
    setSave((prev) => {
      const cur = prev.homeCustomization || { featuredRiderId: null, themeId: 'NIGHT_CITY' as const };
      let nextFeatured = cur.featuredRiderId;
      if (patch.featuredRiderId !== undefined) {
        if (patch.featuredRiderId === null) {
          nextFeatured = null;
        } else if (
          CHARACTER_MAP[patch.featuredRiderId] &&
          !isCharLocked(patch.featuredRiderId) &&
          prev.heroes[patch.featuredRiderId]?.unlocked
        ) {
          nextFeatured = patch.featuredRiderId;
        }
      }
      return {
        ...prev,
        homeCustomization: {
          themeId: patch.themeId ?? cur.themeId,
          featuredRiderId: nextFeatured,
        },
      };
    });
  };

  const handleLevelUp = (charId: string, levels: number) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero || !hero.unlocked) return prev;
      let curLvl = hero.level;
      let pool = prev.expPool;
      for (let i = 0; i < levels; i++) {
        if (curLvl >= 100) break;
        const need = expNeededForLevel(curLvl);
        if (pool < need) break;
        pool -= need;
        curLvl += 1;
      }
      if (curLvl === hero.level) return prev;
      return {
        ...prev,
        expPool: pool,
        heroes: {
          ...prev.heroes,
          [charId]: { ...hero, level: curLvl },
        },
        missions: incrementMissionProgress(prev, { hero_upgrades: 1 }),
      };
    });
  };

  const handleEvolve = (charId: string) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero || hero.evolution >= 5) return prev;
      const cost = (hero.evolution + 1) * 600;
      if (prev.gold < cost) return prev;
      return {
        ...prev,
        gold: prev.gold - cost,
        heroes: {
          ...prev.heroes,
          [charId]: { ...hero, evolution: hero.evolution + 1 },
        },
        missions: incrementMissionProgress(prev, { hero_upgrades: 1 }),
      };
    });
  };

  const handleEvolveWithCrystal = (charId: string) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero || hero.evolution >= 5) return prev;
      const cost = (hero.evolution + 1) * 4;
      if (prev.materials.coreCrystal < cost) return prev;
      return {
        ...prev,
        materials: { ...prev.materials, coreCrystal: prev.materials.coreCrystal - cost },
        heroes: {
          ...prev.heroes,
          [charId]: { ...hero, evolution: hero.evolution + 1 },
        },
        missions: incrementMissionProgress(prev, { hero_upgrades: 1 }),
      };
    });
  };

  const handleUpgradeSkill = (charId: string) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero || hero.skillLevel >= 10) return prev;
      const cost = hero.skillLevel * 350;
      if (prev.gold < cost) return prev;
      return {
        ...prev,
        gold: prev.gold - cost,
        heroes: {
          ...prev.heroes,
          [charId]: { ...hero, skillLevel: hero.skillLevel + 1 },
        },
        missions: incrementMissionProgress(prev, { hero_upgrades: 1 }),
      };
    });
  };

  const handleUpgradeSkillWithModule = (charId: string) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero || hero.skillLevel >= 10) return prev;
      const cost = hero.skillLevel * 3;
      if (prev.materials.skillModule < cost) return prev;
      return {
        ...prev,
        materials: { ...prev.materials, skillModule: prev.materials.skillModule - cost },
        heroes: {
          ...prev.heroes,
          [charId]: { ...hero, skillLevel: hero.skillLevel + 1 },
        },
        missions: incrementMissionProgress(prev, { hero_upgrades: 1 }),
      };
    });
  };

  const handleAwaken = (charId: string) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero || hero.awakening >= 5) return prev;
      const shardCost = (hero.awakening + 1) * 20;
      if (hero.shards < shardCost) return prev;
      return {
        ...prev,
        heroes: {
          ...prev.heroes,
          [charId]: {
            ...hero,
            shards: hero.shards - shardCost,
            awakening: hero.awakening + 1,
          },
        },
        missions: incrementMissionProgress(prev, { hero_upgrades: 1 }),
      };
    });
  };

  const handleEquipItem = (itemUid: string, charId: string | null) => {
    if (charId && isCharLocked(charId)) return;
    setSave((prev) => {
      const targetItem = prev.inventory.find((i) => i.uid === itemUid);
      if (!targetItem) return prev;
      if (charId && isRelicSetLocked(targetItem.setId)) return prev;
      const nextInventory = prev.inventory.map((item) => {
        if (item.uid === itemUid) {
          return { ...item, equippedToCharId: charId };
        }
        if (charId && item.equippedToCharId === charId && item.slot === targetItem.slot) {
          return { ...item, equippedToCharId: null };
        }
        return item;
      });
      return { ...prev, inventory: nextInventory };
    });
  };

  const handleDismantleItem = (itemUid: string) => {
    setSave((prev) => {
      const target = prev.inventory.find((i) => i.uid === itemUid);
      if (!target || target.equippedToCharId) return prev;
      const norm = normalizeRelicItem(target);
      if (norm.isLocked) return prev;
      const salvage = getRelicSalvageRewards(norm);
      return {
        ...prev,
        gold: prev.gold + salvage.gold,
        materials: {
          ...prev.materials,
          gearAlloy: prev.materials.gearAlloy + salvage.alloy,
          relicRemains: (prev.materials.relicRemains || 0) + salvage.relicRemains,
        },
        inventory: prev.inventory.filter((i) => i.uid !== itemUid),
      };
    });
  };

  const handleToggleRelicLock = (itemUid: string) => {
    setSave((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => {
        if (item.uid !== itemUid) return item;
        const nextLocked = !Boolean(item.isLocked);
        return {
          ...item,
          isLocked: nextLocked,
          isTrash: nextLocked ? false : Boolean(item.isTrash),
        };
      }),
    }));
  };

  const handleToggleRelicTrash = (itemUid: string) => {
    setSave((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => {
        if (item.uid !== itemUid) return item;
        const nextTrash = !Boolean(item.isTrash);
        return {
          ...item,
          isTrash: nextTrash,
          isLocked: nextTrash ? false : Boolean(item.isLocked),
        };
      }),
    }));
  };

  const handleBatchSalvageRelics = (mode: 'TRASH' | 'R' | 'R_SR') => {
    setSave((prev) => {
      let gainGold = 0;
      let gainAlloy = 0;
      let gainRemains = 0;
      const keep: EquipmentItem[] = [];

      for (const raw of prev.inventory) {
        const norm = normalizeRelicItem(raw);
        const canSalvage = !norm.equippedToCharId && !norm.isLocked;
        const matches =
          mode === 'TRASH'
            ? Boolean(norm.isTrash)
            : mode === 'R'
              ? norm.rarity === 'R'
              : norm.rarity === 'R' || norm.rarity === 'SR';

        if (canSalvage && matches) {
          const rw = getRelicSalvageRewards(norm);
          gainGold += rw.gold;
          gainAlloy += rw.alloy;
          gainRemains += rw.relicRemains;
        } else {
          keep.push(raw);
        }
      }

      if (keep.length === prev.inventory.length) return prev;
      return {
        ...prev,
        gold: prev.gold + gainGold,
        materials: {
          ...prev.materials,
          gearAlloy: prev.materials.gearAlloy + gainAlloy,
          relicRemains: (prev.materials.relicRemains || 0) + gainRemains,
        },
        inventory: keep,
      };
    });
  };

  const handleUpgradeRelicTo = (itemUid: string, targetLevel: number) => {
    setSave((prev) => {
      const target = prev.inventory.find((i) => i.uid === itemUid);
      if (!target || isRelicSetLocked(target.setId)) return prev;
      const cost = getRelicMultiUpgradeCost(target, targetLevel);
      if (cost.maxed || cost.steps <= 0 || prev.gold < cost.gold || prev.materials.gearAlloy < cost.alloy) {
        return prev;
      }
      const upgraded = upgradeRelicToLevel(target, cost.targetLevel);
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          gearAlloy: prev.materials.gearAlloy - cost.alloy,
        },
        inventory: prev.inventory.map((i) => (i.uid === itemUid ? upgraded : i)),
        missions: incrementMissionProgress(prev, { relic_upgrades: 1 }),
      };
    });
  };

  const handleUpgradeRelic = (itemUid: string) => {
    const target = save.inventory.find((i) => i.uid === itemUid);
    if (!target) return;
    handleUpgradeRelicTo(itemUid, (target.level ?? 0) + 1);
  };

  const handleSynthesizeRelic = (opts: {
    setId: RelicSetId;
    slot: EquipSlot;
    rarity: 'SSR' | 'UR';
    useResin: boolean;
    mainStatKey?: RelicStatKey;
  }): EquipmentItem | null => {
    if (isRelicSetLocked(opts.setId)) return null;
    const remainsCost = opts.rarity === 'UR' ? 200 : 100;
    const resinCost = opts.useResin ? 1 : 0;
    if (
      (save.materials.relicRemains || 0) < remainsCost ||
      (save.materials.selfModelingResin || 0) < resinCost
    ) {
      return null;
    }

    const crafted = synthesizeRelic({
      setId: opts.setId,
      slot: opts.slot,
      rarity: opts.rarity,
      mainStatKey: opts.useResin ? opts.mainStatKey : undefined,
    });

    setSave((prev) => {
      const curRemains = prev.materials.relicRemains || 0;
      const curResin = prev.materials.selfModelingResin || 0;
      if (curRemains < remainsCost || curResin < resinCost) return prev;
      return {
        ...prev,
        materials: {
          ...prev.materials,
          relicRemains: curRemains - remainsCost,
          selfModelingResin: curResin - resinCost,
        },
        inventory: [crafted, ...prev.inventory],
        missions: incrementMissionProgress(prev, { relic_upgrades: 1 }),
      };
    });

    return crafted;
  };

  const handleCraftResin = () => {
    setSave((prev) => {
      const curRemains = prev.materials.relicRemains || 0;
      if (curRemains < 400) return prev;
      return {
        ...prev,
        materials: {
          ...prev.materials,
          relicRemains: curRemains - 400,
          selfModelingResin: (prev.materials.selfModelingResin || 0) + 1,
        },
      };
    });
  };

  const handleAutoEquipHeroRelics = (charId: string) => {
    if (isCharLocked(charId)) return;
    const char = CHARACTER_MAP[charId];
    if (!char) return;
    setSave((prev) => {
      const picked = autoPickBestRelicsForHero(charId, char.role, prev.inventory);
      if (picked.length === 0) return prev;
      const pickedUids = new Set(picked.map((p) => p.uid));
      const pickedSlots = new Set(picked.map((p) => p.slot));
      const nextInventory = prev.inventory.map((item) => {
        if (pickedUids.has(item.uid)) {
          return { ...item, equippedToCharId: charId };
        }
        if (item.equippedToCharId === charId && pickedSlots.has(item.slot)) {
          return { ...item, equippedToCharId: null };
        }
        return item;
      });
      return { ...prev, inventory: nextInventory };
    });
  };

  const handleUnequipAllHeroRelics = (charId: string) => {
    setSave((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) =>
        item.equippedToCharId === charId ? { ...item, equippedToCharId: null } : item
      ),
    }));
  };

  const handleUnlockHeroForm = (charId: string) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      const catalyst = prev.materials.formCatalyst || 0;
      if (!hero || !hero.unlocked || hero.formUnlocked || catalyst < 1) return prev;
      return {
        ...prev,
        materials: {
          ...prev.materials,
          formCatalyst: catalyst - 1,
        },
        heroes: {
          ...prev.heroes,
          [charId]: {
            ...hero,
            formUnlocked: true,
            activeForm: 'FINAL',
          },
        },
      };
    });
  };

  const handleToggleHeroForm = (charId: string, forceMode?: RiderFormMode) => {
    if (isCharLocked(charId)) return;
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero || !hero.unlocked || !hero.formUnlocked) return prev;
      const nextMode: RiderFormMode =
        forceMode || (hero.activeForm === 'FINAL' ? 'BASE' : 'FINAL');
      return {
        ...prev,
        heroes: {
          ...prev.heroes,
          [charId]: {
            ...hero,
            activeForm: nextMode,
          },
        },
      };
    });
  };

  const handleCompleteMutekiHenshin = () => {
    setSave((prev) => {
      const existingMuteki = prev.heroes['PR-020M'] || {
        charId: 'PR-020M',
        unlocked: false,
        level: 1,
        exp: 0,
        evolution: 0,
        skillLevel: 1,
        awakening: 0,
        shards: 0,
      };
      return {
        ...prev,
        heroes: {
          ...prev.heroes,
          'PR-020M': {
            ...existingMuteki,
            charId: 'PR-020M',
            unlocked: true,
          },
        },
      };
    });
    setShowMutekiHenshin(false);
    setFocusHeroId('PR-020M');
    setActivePanel('HEROES');
    setIdleNotice('แปลงร่างสำเร็จ! ปลดล็อกตัวละครระดับ SECRET · Hyper Muteki (PR-020M) เข้าคลังแล้ว!');
    window.setTimeout(() => setIdleNotice(null), 4500);
  };

  const handleUploadCustomSprite = (charId: string, mode: SpriteMode, dataUrl: string | undefined) => {
    setSave((prev) => {
      const hero = prev.heroes[charId];
      if (!hero) return prev;
      return {
        ...prev,
        heroes: {
          ...prev.heroes,
          [charId]: {
            ...hero,
            ...(mode === 'FULL_BODY'
              ? { customFullBodyImage: dataUrl }
              : { customBattleImage: dataUrl }),
          },
        },
      };
    });
  };

  const handleAutoAssignBestTeam = () => {
    setSave((prev) => {
      const unlocked = CHARACTERS.filter((c) => !isCharLocked(c.id) && prev.heroes[c.id]?.unlocked);
      if (unlocked.length === 0) return prev;
      const sorted = [...unlocked].sort((a, b) => {
        const pa = computeHeroStats(a, prev.heroes[a.id], prev.inventory, prev.base?.research).power;
        const pb = computeHeroStats(b, prev.heroes[b.id], prev.inventory, prev.base?.research).power;
        return pb - pa;
      });
      const picked: string[] = [];
      for (const char of sorted) {
        if (picked.length >= 3) break;
        const conflict = getConflictingTeamHeroId(char.id);
        if (conflict && picked.includes(conflict)) continue;
        picked.push(char.id);
      }
      const bestTeam: (string | null)[] = [
        picked[0] || null,
        picked[1] || null,
        picked[2] || null,
      ];
      return {
        ...prev,
        teamIds: bestTeam,
        tutorialStep: 'DONE',
      };
    });
    setActivePanel('BATTLE');
  };

  const handleBattleVictory = (payload: {
    stageId: string;
    floorNumber: number;
    exp: number;
    gold: number;
    gems: number;
    droppedItem: EquipmentItem | null;
  }) => {
    const tbExpGain = Math.round(
      (32 + payload.floorNumber * 6) * (payload.floorNumber % 3 === 0 ? 1.35 : 1)
    );
    setSave((prev) => ({
      ...prev,
      expPool: prev.expPool + payload.exp,
      gold: prev.gold + payload.gold,
      gems: prev.gems + payload.gems,
      totalBattlesWon: prev.totalBattlesWon + 1,
      commanderExp: getEffectiveCommanderExp(prev) + tbExpGain,
      infiniteFloor: payload.floorNumber + 1,
      infiniteBestFloor: Math.max(prev.infiniteBestFloor || 0, payload.floorNumber),
      clearedStages: prev.clearedStages.includes(payload.stageId)
        ? prev.clearedStages
        : [...prev.clearedStages, payload.stageId],
      inventory: payload.droppedItem ? [payload.droppedItem, ...prev.inventory] : prev.inventory,
      missions: incrementMissionProgress(prev, { infinite_wins: 1 }),
    }));
  };

  const handleInfiniteDefeat = (failedFloor: number) => {
    setSave((prev) => ({
      ...prev,
      infiniteFloor: 1,
      infiniteBestFloor: Math.max(prev.infiniteBestFloor || 0, failedFloor),
    }));
  };

  const handleSummon = (count: 1 | 10, bannerId: WishBannerId) => {
    if (isWishBannerLocked(bannerId)) return null;
    const cost = count === 1 ? 160 : 1600;
    const mythicTickets = save.mythicEvent?.summonTickets || 0;
    const useTicket = bannerId === 'MYTHIC' && mythicTickets >= count;
    if (!useTicket && save.gems < cost) return null;

    const {
      results,
      nextEventPity5,
      nextEventPity4,
      nextEventGuaranteed5,
      nextEventGuaranteed4,
      nextStandardPity5,
      nextStandardPity4,
      totalStarglitterGained,
      historyEntries,
    } = rollGachaPull(count, bannerId, save);

    setSave((prev) => {
      const nextHeroes = { ...prev.heroes };
      results.forEach((r) => {
        const cur = nextHeroes[r.char.id] || {
          charId: r.char.id,
          unlocked: false,
          level: 1,
          exp: 0,
          evolution: 0,
          skillLevel: 1,
          awakening: 0,
          shards: 0,
        };
        nextHeroes[r.char.id] = {
          ...cur,
          unlocked: true,
          shards: cur.shards + r.shardsGained,
        };
      });

      const prevEv: MythicEventProgressState = prev.mythicEvent || {
        tokens: 300,
        summonTickets: 3,
        clearedStages: {},
        summonCount: 0,
        stepCounter: 0,
        pityCounter: 0,
        shopPurchases: {},
        claimedMissions: {},
      };
      const canUseTicketNow = bannerId === 'MYTHIC' && (prevEv.summonTickets || 0) >= count;
      const nextMythicEvent: MythicEventProgressState =
        bannerId === 'MYTHIC'
          ? {
              ...prevEv,
              summonTickets: canUseTicketNow ? prevEv.summonTickets - count : prevEv.summonTickets,
              summonCount: (prevEv.summonCount || 0) + count,
              tokens: prevEv.tokens + count * 20,
            }
          : prevEv;

      const nextHasTeam = prev.teamIds.some((id) => id && nextHeroes[id]?.unlocked);
      return {
        ...prev,
        gems: canUseTicketNow ? prev.gems : prev.gems - cost,
        starglitter: (prev.starglitter || 0) + totalStarglitterGained,
        pityCounter: bannerId === 'STANDARD' ? nextStandardPity4 : nextEventPity4,
        urPityCounter: bannerId === 'STANDARD' ? nextStandardPity5 : nextEventPity5,
        eventPity5: nextEventPity5,
        eventPity4: nextEventPity4,
        eventGuaranteed5: nextEventGuaranteed5,
        eventGuaranteed4: nextEventGuaranteed4,
        standardPity5: nextStandardPity5,
        standardPity4: nextStandardPity4,
        heroes: nextHeroes,
        mythicEvent: nextMythicEvent,
        summonHistory: [...historyEntries, ...prev.summonHistory].slice(0, 80),
        tutorialStep: prev.tutorialStep === 'NEED_SUMMON' ? 'NEED_TEAM' : prev.tutorialStep,
        missions: incrementMissionProgress(prev, { summon_pulls: count }),
      };
    });

    return results;
  };

  const handleExchangeStarglitter = () => {
    setSave((prev) => {
      if ((prev.starglitter || 0) < 5) return prev;
      return {
        ...prev,
        starglitter: prev.starglitter - 5,
        gems: prev.gems + 160,
      };
    });
  };

  const handleResetSave = () => {
    const fresh = createInitialSaveState();
    setSave(fresh);
    persistSaveState(fresh, activeStorageKey);
  };

  const handleManualCloudSync = async () => {
    if (authSession.mode !== 'FIREBASE' || !authSession.emailVerified) return;
    setSyncStatus('SYNCING');
    setSyncError(null);
    try {
      await syncCloudSave(authSession, save);
      await syncOnlinePlayerSnapshot(authSession, save, true);
      setSyncStatus('SYNCED');
    } catch (err) {
      setSyncStatus('ERROR');
      setSyncError(
        isFirestoreOfflineError(err)
          ? 'ไม่สามารถเชื่อมต่อคลาวด์ได้ชั่วคราว (กำลังใช้เซฟในเครื่อง)'
          : err instanceof Error
            ? err.message
            : 'ไม่สามารถซิงค์คลาวด์ได้'
      );
      throw err;
    }
  };

  const handleStartEventBattle = (stage: MythicEventStage) => {
    if (MYTHIC_EVENT_DISABLED) return;
    soundFx.tap();
    const config: ModeBattleConfig = {
      modeTitle: '仮面ライダーマイス · EVENT',
      stageTitle: `${stage.stageNumber} ${stage.name}`,
      subtitle: stage.thSubtitle,
      backgroundImage: MYTHIC_EVENT_ASSETS.eventBanner,
      enemies: [stage.bossEnemy, ...stage.minionEnemies],
      onFinish: (result) => {
        if (result.outcome === 'VICTORY') {
          soundFx.victory();
          setSave((prev) => {
            const ev: MythicEventProgressState = prev.mythicEvent || {
              tokens: 300,
              summonTickets: 3,
              clearedStages: {},
              summonCount: 0,
              stepCounter: 0,
              pityCounter: 0,
              shopPurchases: {},
              claimedMissions: {},
            };
            const isFirst = !ev.clearedStages[stage.id];
            const addedGems = isFirst ? stage.firstClearGems : 0;
            const updatedCleared: Record<string, boolean> = {
              ...ev.clearedStages,
              [stage.id]: true,
            };
            return {
              ...prev,
              gold: prev.gold + stage.goldReward,
              gems: prev.gems + addedGems,
              expPool: prev.expPool + stage.expReward,
              mythicEvent: {
                ...ev,
                tokens: ev.tokens + stage.tokenReward,
                clearedStages: updatedCleared,
              },
            };
          });
          setIdleNotice(`ชัยชนะ ${stage.stageNumber}! ได้รับเหรียญกิจกรรม +${stage.tokenReward}`);
        } else {
          soundFx.defeat();
        }
        setShowMythicEventModal(true);
      },
      onCancel: () => {
        setShowMythicEventModal(true);
      },
    };
    triggerSceneTransition(
      {
        subtitle: `EVENT STAGE · ${stage.stageNumber} ${stage.name}`,
        durationMs: 2500,
        variant: 'STAGE',
        showReadyBanner: true,
      },
      () => {
        setShowMythicEventModal(false);
        setActiveModeBattle(config);
      }
    );
  };

  const unlockedModesCount = MODE_UNLOCKS.filter((m) => commanderLevel >= m.requiredLevel).length;
  const totalModesCount = MODE_UNLOCKS.length;
  const claimableMissionsCount = getTotalClaimableMissionsCount(save);
  const infiniteBossIn = save.infiniteFloor % 3 === 0 ? 0 : 3 - (save.infiniteFloor % 3);
  const isSpaceOpen = activePanel !== 'BATTLE' || showMythicEventModal;
  const isRealmOpen = activePanel !== 'BATTLE' && activePanel !== 'HOME';
  const isInfinitePanelVisible =
    !isSpaceOpen &&
    (hoverInfiniteBtn || showInfiniteDetails) &&
    !isModeAlertOpen &&
    !isModeGuideLocked &&
    !activeModeBattle;
  const openOnlineLeaderboard = (cat: OnlineLeaderboardCategory = 'ARENA') => {
    soundFx.tap();
    setShowMoreModal(false);
    setShowInfiniteDetails(false);
    setLeaderboardCategory(cat);
    setShowOnlineLeaderboard(true);
  };

  const openFriendsProfile = (tab: FriendsProfileTab = 'FRIENDS') => {
    soundFx.tap();
    setShowMoreModal(false);
    setShowInfiniteDetails(false);
    setFriendsProfileTab(tab);
    setShowFriendsProfileModal(true);
  };

  const handleSaveProfileCustomization = async (
    nextName: string,
    nextProfile: CommanderProfileState
  ) => {
    const cleanName = nextName.trim().slice(0, 64) || 'Commander';
    const isArenaCosmetic = ARENA_COSMETICS.some(
      (c) => c.id === nextProfile.frameId && save.arena.unlockedCosmetics.includes(c.id)
    );
    const updatedSave: PlayerSaveState = {
      ...save,
      playerName: cleanName,
      profile: nextProfile,
      arena: isArenaCosmetic
        ? { ...save.arena, equippedCosmeticId: nextProfile.frameId }
        : save.arena,
    };
    setSave(updatedSave);
    persistSaveState(updatedSave, activeStorageKey);
    if (authSession.mode === 'FIREBASE' && authSession.emailVerified) {
      await syncCloudSave(authSession, updatedSave);
      await syncOnlinePlayerSnapshot(authSession, updatedSave, true);
    }
  };

  const handleLaunchFriendlyDuel = (opponent: OnlinePlayerSnapshot) => {
    const hasTeam = save.teamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked));
    if (!hasTeam) {
      setActivePanel('TEAM');
      setIdleNotice('กรุณาจัดทีมอย่างน้อย 1 ตัวก่อนท้าประลองเพื่อน');
      window.setTimeout(() => setIdleNotice(null), 2800);
      return;
    }
    soundFx.tap();
    const rivalRiders: RivalRiderEnemy[] =
      opponent.defenseUnits && opponent.defenseUnits.length > 0
        ? opponent.defenseUnits.map((unit, i) => {
            const ch = CHARACTER_MAP[unit.charId] || CHARACTERS[i];
            return {
              uid: `friend-rival-${opponent.uid}-${i}`,
              charDef: ch,
              hp: Math.max(300, unit.hp),
              atk: Math.max(40, unit.atk),
              def: Math.max(15, unit.def),
              spd: Math.max(60, unit.spd),
              formMode: unit.formMode,
            };
          })
        : (opponent.defenseTeamIds.length > 0
            ? opponent.defenseTeamIds
            : [CHARACTERS[0].id, CHARACTERS[1].id, CHARACTERS[2].id]
          ).map((id, i) => {
            const ch = CHARACTER_MAP[id] || CHARACTERS[i];
            const scale = Math.max(0.9, opponent.commanderLevel / 10);
            return {
              uid: `friend-rival-${opponent.uid}-${i}`,
              charDef: ch,
              hp: Math.round(1250 * scale),
              atk: Math.round(150 * scale),
              def: Math.round(65 * scale),
              spd: Math.round(ch.baseStats.spd * 1.05),
            };
          });

    const league = getArenaLeague(opponent.arenaRating);
    setActiveModeBattle({
      modeTitle: 'FRIENDLY DUEL · ประลองกระชับมิตร 3v3',
      stageTitle: `VS ${opponent.displayName} (${league.league})`,
      subtitle: 'การประลองกระชับมิตรกับเพื่อนออนไลน์ · ไม่เสีย Rating Arena',
      backgroundImage: STAGE_BACKGROUNDS.geatsDgp,
      rivalRiders,
      onCancel: () => {},
      onFinish: ({ outcome }) => {
        if (outcome === 'VICTORY') {
          soundFx.victory();
          setSave((prev) => ({
            ...prev,
            gold: prev.gold + 250,
            commanderExp: getEffectiveCommanderExp(prev) + 30,
          }));
          setIdleNotice(`ชนะศึกกระชับมิตรกับ ${opponent.displayName}! (+250 Gold, +30 Rank EXP)`);
        } else {
          soundFx.defeat();
          setIdleNotice(`จบศึกกระชับมิตรกับ ${opponent.displayName} — ลองปรับทีมแล้วสู้ใหม่!`);
        }
        window.setTimeout(() => setIdleNotice(null), 3200);
      },
    });
  };

  const isMenuOverlayOpen =
    activePanel !== 'BATTLE' ||
    showMoreModal ||
    showMissionsModal ||
    showSettingsModal ||
    showMythicEventModal ||
    showRedeemModal ||
    showMutekiHenshin ||
    showSoundSettings ||
    showGraphicsSettings ||
    showOnlineLeaderboard ||
    showFriendsProfileModal ||
    showPatrolModal ||
    activeModeBattle !== null ||
    isModeAlertOpen ||
    sceneTransition !== null;
  const isBattleSuspended = activeModeBattle !== null || showMutekiHenshin;
  isOverlayOpenRef.current = isMenuOverlayOpen;

  const openMythicEventSpace = () => {
    if (MYTHIC_EVENT_DISABLED) return;
    if (isModeAlertOpen || isModeGuideLocked || isRookieTutorialLocked) return;
    soundFx.sparkle();
    setShowMoreModal(false);
    if (!modeTut?.activeMode) {
      triggerSceneTransition(
        {
          subtitle: 'SPECIAL REALM · 仮面ライダーマイス',
          durationMs: 820,
          startRiderIndex: 11,
          playSound: false,
        },
        () => {
          setShowMythicEventModal(true);
        }
      );
      return;
    }
    setShowMythicEventModal(true);
  };

  const enterGameWithTransition = () => {
    triggerSceneTransition(
      {
        subtitle: 'RIDER COMMAND CENTER',
        durationMs: 1180,
      },
      () => {
        setShowAuthModal(false);
        setActivePanel('HOME');
        setScreen('GAME');
      }
    );
  };

  const returnToTitleWithTransition = () => {
    triggerSceneTransition(
      {
        subtitle: 'ARCADE TITLE LOBBY',
        durationMs: 1050,
      },
      () => {
        setShowMoreModal(false);
        setScreen('TITLE');
      }
    );
  };

  return (
    <LandscapeGuard>
      {screen === 'TITLE' ? (
        <>
          <TitleScreen
            session={authSession}
            authReady={authReady}
            soundEnabled={save.soundEnabled}
            syncStatus={syncStatus}
            onToggleSound={handleToggleMasterSound}
            onOpenSoundSettings={() => setShowSoundSettings(true)}
            onOpenGraphicsSettings={() => setShowGraphicsSettings(true)}
            onOpenAuthModal={() => setShowAuthModal(true)}
            onStartGame={enterGameWithTransition}
          />
          <AuthModal
            open={showAuthModal}
            session={authSession}
            syncStatus={syncStatus}
            syncError={syncError}
            onClose={() => setShowAuthModal(false)}
            onEnterAsGuest={() => {
              setSavedGuestPreference(true);
              setGuestMode(true);
              enterGameWithTransition();
            }}
            onEnterGameNow={enterGameWithTransition}
            onManualCloudSync={handleManualCloudSync}
          />
          <SoundSettingsModal
            open={showSoundSettings}
            settings={effectiveSoundSettings}
            onChange={handleUpdateSoundSettings}
            onClose={() => setShowSoundSettings(false)}
          />
        </>
      ) : (
      <div className="relative w-full h-full overflow-hidden bg-[#090B10] text-[#F1EDE4]">
      {/* RIDER COMMAND CENTER HOME LOBBY (Active when on HOME; BattleView is unmounted!) */}
      {activePanel === 'HOME' && !showMythicEventModal && (
        <HomeLobbyView
          save={save}
          claimableMissionsCount={claimableMissionsCount}
          pendingFriendRequestCount={pendingFriendRequestCount}
          rookieAllDone={rookieRoadmap.allDone}
          patrolCapsules={patrolState.energyCapsules}
          patrolMaxCapsules={patrolState.maxEnergyCapsules}
          patrolIsRunning={patrolState.isPatrolling}
          parallaxEnabled={effectiveGraphicsSettings.parallax}
          isLockedByOverlay={isModeAlertOpen || activeModeBattle !== null || showMoreModal || showMissionsModal || showSettingsModal || showRedeemModal || showSoundSettings || showGraphicsSettings || showOnlineLeaderboard || showFriendsProfileModal || showPatrolModal || showStarterGuide}
          onNavigateTab={(tab) => handleOpenPanel(tab)}
          onOpenShop={(category) => {
            setInitialShopCategory(category || 'FEATURED');
            handleOpenPanel('SHOP');
          }}
          onOpenModes={() => {
            setInitialModeView('OVERVIEW');
            handleOpenPanel('MODES');
          }}
          onOpenInfiniteBattle={() => handleOpenPanel('BATTLE')}
          onOpenSummonBanner={(bannerId) => {
            setInitialSummonBanner(bannerId);
            handleOpenPanel('SUMMON');
          }}
          onOpenHeroDetails={(charId) => {
            setFocusHeroId(charId);
            handleOpenPanel('HEROES');
          }}
          onOpenMissions={() => setShowMissionsModal(true)}
          onOpenPatrol={() => setShowPatrolModal(true)}
          onOpenLeaderboard={() => openOnlineLeaderboard('ARENA')}
          onOpenRedeem={() => setShowRedeemModal(true)}
          onOpenProfile={() => openFriendsProfile(pendingFriendRequestCount > 0 ? 'FRIENDS' : 'CUSTOMIZE')}
          onOpenGuide={() => setShowStarterGuide(true)}
          onOpenSettings={() => {
            setShowMoreGuide(false);
            setConfirmResetMore(false);
            setShowSettingsModal(true);
          }}
          onToggleSound={handleToggleMasterSound}
          onClaimIdle={handleClaimIdle}
          onUpdateHomeCustomization={handleUpdateHomeCustomization}
          onOpenMythicEvent={MYTHIC_EVENT_DISABLED ? undefined : openMythicEventSpace}
        />
      )}

      {/* LIVE FULL-SCREEN INFINITE MODE BATTLE ARENA (completely unmounted on HOME & menus) */}
      {activePanel === 'BATTLE' && (
        <div
          className="w-full h-full"
          data-sprite-paused={showMythicEventModal ? '1' : undefined}
          style={showMythicEventModal ? { visibility: 'hidden', contentVisibility: 'hidden' } : undefined}
        >
          <BattleView
            save={save}
            isOverlayOpen={isBattleSuspended}
            isBackgroundMode={isMenuOverlayOpen}
            onBattleVictory={handleBattleVictory}
            onInfiniteDefeat={handleInfiniteDefeat}
            onGoToTeam={() => handleOpenPanel('TEAM')}
            onGoToHeroes={() => handleOpenPanel('HEROES')}
            onGoToSummon={() => handleOpenPanel('SUMMON')}
            onGoToModes={() => handleOpenPanel('MODES')}
            onAutoAssignTeam={handleAutoAssignBestTeam}
            onToggleHeroForm={handleToggleHeroForm}
            onOpenGuide={() => {
              soundFx.tap();
              setShowStarterGuide(true);
            }}
            onTransitionToStage={handleTransitionToStage}
            onOpenEvent={MYTHIC_EVENT_DISABLED ? undefined : openMythicEventSpace}
            onOpenMore={() => {
              if (isModeAlertOpen || isModeGuideLocked || isRookieTutorialLocked) return;
              setShowMoreGuide(false);
              setConfirmResetMore(false);
              setShowMoreModal(true);
            }}
            patrolSummary={{
              energyCapsules: patrolState.energyCapsules,
              maxEnergyCapsules: patrolState.maxEnergyCapsules,
              syncPct: patrolState.syncPct,
              isPatrolling: patrolState.isPatrolling,
            }}
            onOpenPatrol={() => {
              if (isModeAlertOpen || isModeGuideLocked || isRookieTutorialLocked) return;
              soundFx.tap();
              setShowPatrolModal(true);
            }}
          />
        </div>
      )}

      {/* Idle Stage Transition Layer: strictly active only during Infinite Battle */}
      {activePanel === 'BATTLE' && (
        <SceneTransition
          config={idleStageTransition}
          zIndexClassName="z-[25]"
          hidden={isSpaceOpen}
          onMidpoint={() => {
            const action = idleTransitionMidpointActionRef.current;
            idleTransitionMidpointActionRef.current = null;
            if (action) action();
          }}
          onComplete={() => {
            idleTransitionMidpointActionRef.current = null;
            setIdleStageTransition(null);
          }}
        />
      )}

      {/* SLIM CLEAN TOP HUD BAR */}
      {!isSpaceOpen && (
      <header className="battle-top-hud fixed top-0 left-0 right-0 z-30 bg-[#090C16]/88 backdrop-blur-xs border-b border-white/12 px-2 sm:px-3 pl-safe pr-safe flex items-center justify-between gap-1.5 sm:gap-3 overflow-hidden pt-safe">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {/* Unified Commander Level + Profile + Friends Button */}
          {(() => {
            const avatarChar =
              (save.profile?.avatarCharId && CHARACTER_MAP[save.profile.avatarCharId]) ||
              CHARACTER_MAP[save.teamIds.find(Boolean) || ''] ||
              CHARACTERS[0];
            const isProfileLocked = isModeAlertOpen || isModeGuideLocked || isRookieTutorialLocked;
            return (
              <button
                type="button"
                disabled={isProfileLocked}
                onClick={() => {
                  if (isProfileLocked) return;
                  openFriendsProfile(pendingFriendRequestCount > 0 ? 'FRIENDS' : 'CUSTOMIZE');
                }}
                aria-label="โปรไฟล์ เพื่อนออนไลน์ และเลเวลผู้บัญชาการ"
                title={`โปรไฟล์ · เพื่อนออนไลน์ · Commander LV ${commanderLevel} (${commanderProgress.currentLevelExp.toLocaleString()}/${commanderProgress.nextLevelExp.toLocaleString()} TB)`}
                className={`battle-hud-btn battle-hud-profile-btn relative h-7 md:h-9 bg-gradient-to-r from-[#1A2040] via-[#1B1836] to-[#13203A] border-2 border-[#D9B675]/65 pl-1 pr-2 md:pr-2.5 flex items-center gap-1.5 md:gap-2 shrink-0 shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-all ${
                  isProfileLocked
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:border-amber-300 hover:brightness-110 cursor-pointer'
                }`}
              >
                <span className="relative w-5 h-5 md:w-7 md:h-7 bg-[#090C16] border border-amber-300/60 flex items-center justify-center shrink-0 overflow-hidden">
                  <PixelSprite
                    character={avatarChar}
                    mode="FULL_BODY"
                    anim="IDLE"
                    size={26}
                    customImageUrl={save.heroes[avatarChar.id]?.customFullBodyImage}
                  />
                </span>
                <div className="flex flex-col items-start justify-center min-w-0 leading-none gap-0.5 md:gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] md:text-[11px] font-bold text-[#F8F3E6] truncate max-w-[74px] sm:max-w-[110px]">
                      {save.playerName || 'Commander'}
                    </span>
                    <span className="text-[9.5px] md:text-[10px] font-mono font-bold text-amber-300 whitespace-nowrap">
                      LV {commanderLevel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="battle-hud-exp-bar w-12 sm:w-20 md:w-24 h-1.5 bg-[#07090F] border border-black/90 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-cyan-300 transition-all"
                        style={{ width: `${commanderProgress.progressPct}%` }}
                      />
                    </div>
                    <span className="hidden lg:inline text-[9px] font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {commanderProgress.currentLevelExp.toLocaleString()}/{commanderProgress.nextLevelExp.toLocaleString()}
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 pl-1 sm:pl-1.5 ml-0.5 border-l border-white/15 text-[9.5px] font-mono text-cyan-200 shrink-0">
                  <Users className="w-3 h-3 text-cyan-300" />
                  <span className="hidden md:inline">เพื่อน</span>
                  {pendingFriendRequestCount > 0 && (
                    <span className="min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[8.5px] font-mono font-bold flex items-center justify-center border border-black shadow">
                      {pendingFriendRequestCount}
                    </span>
                  )}
                </span>
              </button>
            );
          })()}

          {/* Compact Utility Icons */}
          <button
            onClick={handleToggleMasterSound}
            aria-label={save.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={save.soundEnabled ? 'ปิดเสียงทั้งหมด' : 'เปิดเสียงทั้งหมด'}
            className="battle-hud-icon-btn h-6 w-6 md:h-8 md:w-8 bg-[#1B1836] hover:bg-[#26224C] text-slate-200 pixel-btn flex items-center justify-center cursor-pointer shrink-0"
          >
            {save.soundEnabled ? <Volume2 className="w-3 h-3 md:w-3.5 md:h-3.5 text-amber-300" /> : <VolumeX className="w-3 h-3 md:w-3.5 md:h-3.5 text-slate-500" />}
          </button>

          <button
            onClick={() => {
              soundFx.tap();
              setShowStarterGuide(true);
            }}
            aria-label="คู่มือผู้เล่นใหม่"
            title="คู่มือผู้เล่นใหม่ & วิธีเล่น"
            className="battle-hud-btn relative h-6 w-6 md:h-8 md:w-8 bg-[#1B1836] hover:bg-[#26224C] text-amber-300 pixel-btn flex items-center justify-center cursor-pointer shrink-0"
          >
            <HelpCircle className="w-3 h-3 md:w-3.5 md:h-3.5" />
            {!rookieRoadmap.allDone && (
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400 border border-black" />
            )}
          </button>

          <button
            disabled={isRookieTutorialLocked}
            onClick={() => {
              if (isRookieTutorialLocked) return;
              openOnlineLeaderboard('ARENA');
            }}
            aria-label="อันดับผู้เล่นออนไลน์"
            title="อันดับผู้บัญชาการออนไลน์ (Global Rankings)"
            className={`battle-hud-btn h-6 w-6 md:h-8 md:w-auto md:px-2 bg-[#1B1836] text-amber-300 pixel-btn flex items-center justify-center gap-1 shrink-0 ${
              isRookieTutorialLocked ? 'opacity-35 cursor-not-allowed' : 'hover:bg-[#26224C] cursor-pointer'
            }`}
          >
            <Trophy className="w-3 h-3 md:w-3.5 md:h-3.5 text-amber-300" />
            <span className="battle-hud-label hidden md:inline text-[10.5px] font-bold">RANK</span>
          </button>

          <button
            disabled={isRookieTutorialLocked}
            onClick={() => {
              if (isRookieTutorialLocked) return;
              soundFx.tap();
              setShowMissionsModal(true);
            }}
            aria-label="ภารกิจรายวัน สัปดาห์ และเดือน"
            title="ภารกิจรายวัน / สัปดาห์ / เดือน (Missions)"
            className={`battle-hud-btn relative h-6 w-6 md:h-8 md:w-auto md:px-2 bg-[#1B1836] text-amber-200 pixel-btn flex items-center justify-center gap-1 shrink-0 ${
              isRookieTutorialLocked ? 'opacity-35 cursor-not-allowed' : 'hover:bg-[#26224C] cursor-pointer'
            }`}
          >
            <ClipboardCheck className="w-3 h-3 md:w-3.5 md:h-3.5 text-emerald-300" />
            <span className="battle-hud-label hidden md:inline text-[10.5px] font-bold">QUEST</span>
            {claimableMissionsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[8.5px] font-mono font-bold flex items-center justify-center border border-black shadow">
                {claimableMissionsCount}
              </span>
            )}
          </button>
        </div>

        {/* Right Cluster: Idle Chest + Gold + Gem */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          <button
            disabled={isRookieTutorialLocked}
            onClick={() => {
              if (isRookieTutorialLocked) return;
              handleClaimIdle();
            }}
            title="Claim Idle Chest Rewards"
            className={`battle-hud-btn h-6 md:h-8 px-1.5 md:px-2.5 bg-[#1B1836] text-amber-300 pixel-btn flex items-center gap-1 text-[10px] md:text-[11px] font-bold whitespace-nowrap ${
              isRookieTutorialLocked ? 'opacity-35 cursor-not-allowed' : 'hover:bg-[#26214D] cursor-pointer'
            }`}
          >
            <Gift className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
            <span className="battle-hud-label hidden sm:inline">CHEST</span>
          </button>

          <div className="battle-hud-btn h-6 md:h-8 bg-[#1B1836] pixel-frame px-1.5 md:px-2.5 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-mono tabular-nums whitespace-nowrap">
            <ItemIcon id="gold" size={16} />
            <span className="text-amber-300 font-bold">{save.gold.toLocaleString()}</span>
          </div>

          <div className="battle-hud-btn h-6 md:h-8 bg-[#1B1836] pixel-frame pl-1 md:pl-1.5 pr-0.5 md:pr-1 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-mono tabular-nums whitespace-nowrap">
            <img
              src={ITEM_ICON_GEM}
              alt="Rider Gem"
              className="w-4 h-4 md:w-5 md:h-5 object-contain shrink-0"
            />
            <span className="text-sky-300 font-bold">{save.gems.toLocaleString()}</span>
            <span className="hidden sm:inline text-slate-400 text-[9px] md:text-[10px]">GEM</span>
            <button
              disabled={isRookieTeamLocked}
              onClick={() => {
                setInitialShopCategory('GEM_CENTER');
                handleOpenPanel('SHOP');
              }}
              aria-label="Open Gem Center"
              title="ไปที่ GEM CENTER"
              className={`battle-hud-gem-plus w-4 h-4 md:w-5 md:h-5 bg-sky-600 text-white pixel-btn flex items-center justify-center ${
                isRookieTeamLocked ? 'opacity-35 cursor-not-allowed' : 'hover:bg-sky-500 cursor-pointer'
              }`}
            >
              <Plus className="w-2.5 h-2.5 md:w-3 md:h-3" />
            </button>
          </div>
        </div>
      </header>
      )}

      {/* Idle Claim Toast */}
      {idleNotice && (
        <div className="fixed top-14 right-4 z-50 bg-emerald-950/95 border-2 border-emerald-400 px-3.5 py-2 text-xs font-mono font-bold text-emerald-200 shadow-xl">
          Idle Chest: {idleNotice}
        </div>
      )}

      {/* RESPONSIVE NAVIGATION DOCK (Left Sidebar on Desktop/Tablet -> Bottom Bar on Mobile Landscape) */}
      {!isSpaceOpen && (
      <aside className="battle-nav-dock no-scrollbar">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePanel === item.id;
          const isInfiniteBtn = item.id === 'BATTLE';
          const blockedByModeGuide = isModeGuideLocked && item.id !== 'MODES';
          const blockedByRookieTutorial =
            isRookieTutorialLocked && rookieAllowedPanel !== null && item.id !== rookieAllowedPanel;
          const isDockDisabled = blockedByModeGuide || blockedByRookieTutorial || isModeAlertOpen;
          const tutorialStepBadge =
            (save.tutorialStep === 'NEED_SUMMON' && item.id === 'SUMMON')
              ? '1'
              : (save.tutorialStep === 'NEED_TEAM' && item.id === 'TEAM')
                ? '2'
                : (item.id === 'MODES' && modeTut?.activeMode)
                  ? '!'
                  : null;
          return (
            <button
              key={item.id}
              disabled={isDockDisabled}
              onClick={() => handleOpenPanel(item.id)}
              onMouseEnter={isInfiniteBtn ? () => setHoverInfiniteBtn(true) : undefined}
              onMouseLeave={isInfiniteBtn ? () => setHoverInfiniteBtn(false) : undefined}
              onFocus={isInfiniteBtn ? () => setHoverInfiniteBtn(true) : undefined}
              onBlur={isInfiniteBtn ? () => setHoverInfiniteBtn(false) : undefined}
              title={
                isInfiniteBtn
                  ? `Infinite Mode · ชั้น ${save.infiniteFloor} (Best FL ${save.infiniteBestFloor || 0}) · บอสทุก 3 ชั้น · แพ้รีเซ็ตชั้น 1`
                  : undefined
              }
              className={`relative p-1 flex flex-col items-center justify-center gap-0.5 shrink-0 pixel-btn battle-nav-btn ${
                item.bg
              } ${
                isDockDisabled
                  ? 'opacity-30 cursor-not-allowed grayscale-[35%]'
                  : isActive
                    ? 'ring-2 ring-amber-300 scale-[1.03] cursor-pointer'
                    : tutorialStepBadge
                      ? 'ring-3 ring-yellow-300 animate-pulse cursor-pointer shadow-[0_0_16px_rgba(253,224,71,0.5)]'
                      : item.id === 'SUMMON'
                        ? 'ring-1 ring-pink-400/80 opacity-95 hover:opacity-100 cursor-pointer'
                        : 'opacity-90 hover:opacity-100 cursor-pointer'
              }`}
            >
              {tutorialStepBadge ? (
                <span className="battle-nav-badge absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-400 text-[#090A0F] border border-black font-mono font-bold text-[9.5px] flex items-center justify-center">
                  {tutorialStepBadge}
                </span>
              ) : item.id === 'SUMMON' ? (
                <span className="battle-nav-badge absolute -top-1.5 -right-1.5 px-1 h-4 bg-gradient-to-r from-rose-600 to-amber-500 text-white border border-amber-200 font-mono font-bold text-[8px] flex items-center justify-center shadow">
                  EVENT
                </span>
              ) : item.id === 'MODES' ? (
                <span className="battle-nav-badge absolute -top-1.5 -right-1.5 px-1 h-4 bg-[#0C0F1C] text-amber-300 border border-amber-400/70 font-mono font-bold text-[8.5px] flex items-center justify-center">
                  {unlockedModesCount}/{totalModesCount}
                </span>
              ) : isInfiniteBtn ? (
                <span className="battle-nav-badge absolute -top-1.5 -right-1.5 px-1 h-4 bg-[#0C0F1C] text-orange-200 border border-orange-400/80 font-mono font-bold text-[8.5px] flex items-center justify-center tabular-nums">
                  FL{save.infiniteFloor}
                </span>
              ) : null}
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white drop-shadow-[0_2px_0_#000] shrink-0" />
              <span
                className="text-[9px] sm:text-[9.5px] font-bold text-white tracking-tight drop-shadow-[0_1px_0_#000] whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isInfiniteBtn ? 'INFINITE' : item.label}
              </span>
              {isInfiniteBtn && (
                <span className="battle-nav-best text-[8px] font-mono text-amber-200 leading-none tabular-nums">
                  BEST {save.infiniteBestFloor || 0}
                </span>
              )}
            </button>
          );
        })}

        {/* Infinite Mode Details Card anchored next to dock */}
        {isInfinitePanelVisible && (
          <div
            onMouseEnter={() => setHoverInfiniteBtn(true)}
            onMouseLeave={() => setHoverInfiniteBtn(false)}
            className="battle-infinite-popover absolute w-72 max-w-[calc(100vw-1rem)] bg-[#0B0E1A]/95 border-2 border-orange-400/80 p-3 shadow-[0_8px_28px_rgba(0,0,0,0.85)] space-y-2 z-50"
          >
            <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-1.5">
              <div>
                <div className="text-[9px] font-mono font-bold text-orange-300 uppercase">
                  CORE BATTLE MODE
                </div>
                <div className="text-xs font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  INFINITE MODE · ตะลุยด่านไม่สิ้นสุด
                </div>
              </div>
              {showInfiniteDetails && (
                <button
                  type="button"
                  onClick={() => setShowInfiniteDetails(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                  aria-label="ปิดรายละเอียด Infinite Mode"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono tabular-nums">
              <div className="bg-[#13182E] border border-orange-500/35 px-2 py-1">
                <span className="text-slate-400">CURRENT:</span>{' '}
                <strong className="text-orange-300">FL {save.infiniteFloor}</strong>
              </div>
              <div className="bg-[#13182E] border border-emerald-500/35 px-2 py-1">
                <span className="text-slate-400">BEST:</span>{' '}
                <strong className="text-emerald-300">FL {save.infiniteBestFloor || 0}</strong>
              </div>
            </div>

            <ul className="text-[11px] text-slate-200 space-y-1 leading-snug">
              <li>
                • <strong className="text-rose-300">บอสทุก 3 ชั้น:</strong>{' '}
                {infiniteBossIn === 0 ? 'ชั้นนี้คือชั้นบอส!' : `อีก ${infiniteBossIn} ชั้นพบบอส`}
              </li>
              <li>
                • <strong className="text-amber-300">รางวัล:</strong> Rank EXP · Rider EXP · Gold · Gems (ไม่ดรอปอุปกรณ์)
              </li>
              <li>
                • <strong className="text-slate-300">Defeat Rule:</strong> หากแพ้จะรีเซ็ตกลับชั้น 1 ใหม่ทันที
              </li>
            </ul>

            <button
              type="button"
              onClick={() => openOnlineLeaderboard('INFINITE')}
              className="w-full py-1.5 px-2.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/60 text-amber-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-300" />
              <span>ดูอันดับโลก Infinite Mode</span>
            </button>
          </div>
        )}
      </aside>
      )}

      {/* DEDICATED FULL-SCREEN GENSHIN-STYLE REALM SPACES (HEROES / TEAM / BAG / SUMMON / MODES / CODEX) */}
      {isRealmOpen && (() => {
        const spaceMeta = MENU_SPACE_META[activePanel as MenuSpaceId];
        const activeDockItem = DOCK_ITEMS.find((d) => d.id === activePanel);
        const SpaceIcon = activeDockItem?.icon || Sparkles;
        return (
          <div
            className="fixed inset-0 z-40 flex flex-col overflow-hidden text-[#F1EDE4]"
            style={{
              backgroundColor: spaceMeta.backgroundColor,
              backgroundImage: spaceMeta.backgroundImage,
            }}
          >
            {/* Subtle cosmic starfield / grid lines */}
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.22) 1px, transparent 0)',
                backgroundSize: '32px 32px',
              }}
            />

            {/* Full-Width Top Navigation Bar (safe-area aware, zero status-bar overlap) */}
            <header className="realm-header relative z-20 px-2 sm:px-3.5 pl-safe pr-safe pt-safe bg-[#060C1A]/94 backdrop-blur-md border-b border-sky-400/25 shrink-0 shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
              <div className="realm-header-inner flex items-center justify-between gap-1.5 sm:gap-2 min-h-[36px] sm:min-h-[44px] w-full">
                {/* Left: Area Icon & Realm Title */}
                <div className="flex items-center gap-2 min-w-0 shrink-0">
                  <div
                    className={`realm-title-icon w-6 h-6 sm:w-7 sm:h-7 bg-gradient-to-br ${spaceMeta.iconBg} border border-sky-300/45 flex items-center justify-center shrink-0 shadow-md`}
                  >
                    <SpaceIcon className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="realm-title-text min-w-0 hidden xl:block">
                    <div
                      className={`text-xs font-bold tracking-wider truncate ${spaceMeta.accentText}`}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {activePanel === 'MODES' && isModeGuideLocked && modeTut?.activeMode
                        ? `MODE TUTORIAL · ${MODE_UNLOCK_MAP[modeTut.activeMode].title}`
                        : spaceMeta.title}
                    </div>
                    <div className="hidden 2xl:block text-[10px] text-slate-400 truncate">
                      {spaceMeta.subtitle}
                    </div>
                  </div>
                </div>

                {/* Center: Quick-Jump Area Tabs */}
                <nav
                  aria-label="Game Spaces"
                  className="realm-nav flex-1 flex items-center justify-start lg:justify-center gap-1 overflow-x-auto no-scrollbar min-w-0 py-0.5"
                >
                  {DOCK_ITEMS.filter((item) => item.id !== 'BATTLE').map((item) => {
                    const TabIcon = item.icon;
                    const isTabActive = activePanel === item.id;
                    const blocked =
                      (isModeGuideLocked && item.id !== 'MODES') ||
                      (isRookieTutorialLocked && rookieAllowedPanel !== null && item.id !== rookieAllowedPanel);
                    return (
                      <button
                        key={item.id}
                        disabled={blocked || isModeAlertOpen}
                        onClick={() => handleOpenPanel(item.id)}
                        title={item.label}
                        className={`realm-tab-btn px-1.5 sm:px-2 lg:px-2.5 py-1 text-[10px] sm:text-[10.5px] lg:text-[11px] font-bold flex items-center gap-1 border transition-colors shrink-0 whitespace-nowrap ${
                          blocked || isModeAlertOpen
                            ? 'opacity-30 cursor-not-allowed bg-transparent border-transparent text-slate-500'
                            : isTabActive
                              ? 'bg-[#EAB308] text-[#081022] border-[#FDE047] shadow-[0_0_10px_rgba(234,179,8,0.35)] cursor-default'
                              : 'bg-[#0C152B]/85 hover:bg-[#17284A] text-slate-200 border-sky-400/20 hover:border-sky-300/50 cursor-pointer'
                        }`}
                      >
                        {blocked ? <Lock className="w-3 h-3 shrink-0" /> : <TabIcon className="w-3.5 h-3.5 shrink-0" />}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {/* Right: Resource Bar & Close Button */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="realm-resources flex items-center gap-1.5 bg-[#040812]/92 border border-sky-400/25 px-1.5 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-mono tabular-nums whitespace-nowrap">
                    {activePanel === 'SUMMON' && (
                      <>
                        {!MYTHIC_EVENT_DISABLED && (save.mythicEvent?.summonTickets || 0) > 0 && (
                          <>
                            <span className="inline-flex items-center gap-1 text-pink-300 font-bold">
                              <Ticket className="w-3 h-3 text-pink-400" />
                              <span>{save.mythicEvent?.summonTickets}</span>
                            </span>
                            <span className="w-[1px] h-3.5 bg-sky-400/20" />
                          </>
                        )}
                        <span className="hidden sm:inline-flex items-center gap-1 text-amber-200">
                          <span className="text-amber-300">✦</span>
                          <span>{save.starglitter}</span>
                        </span>
                        <span className="hidden sm:block w-[1px] h-3.5 bg-sky-400/20" />
                      </>
                    )}
                    <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                      <ItemIcon id="gold" size={14} />
                      {save.gold.toLocaleString()}
                    </span>
                    {!isModeGuideLocked && !isRookieTutorialLocked && (
                      <button
                        onClick={() => {
                          setInitialShopCategory('GOLD_EXCHANGE');
                          handleOpenPanel('SHOP');
                        }}
                        aria-label="ไปที่หน้าแลกเปลี่ยนทอง"
                        title="ไปที่ GOLD EXCHANGE"
                        className="w-4.5 h-4.5 sm:w-5 sm:h-5 bg-amber-500 hover:bg-amber-400 border border-amber-200/70 text-[#040914] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3 stroke-[2.5]" />
                      </button>
                    )}
                    <span className="w-[1px] h-3.5 bg-sky-400/20" />
                    <span className="inline-flex items-center gap-1 text-sky-300 font-bold">
                      <ItemIcon id="gem" size={14} />
                      {save.gems.toLocaleString()}
                    </span>
                    {!isModeGuideLocked && !isRookieTutorialLocked && (
                      <button
                        onClick={() => {
                          setInitialShopCategory('GEM_CENTER');
                          handleOpenPanel('SHOP');
                        }}
                        aria-label="ไปที่ศูนย์เติมเพชร"
                        title="ไปที่ GEM CENTER"
                        className="w-4.5 h-4.5 sm:w-5 sm:h-5 bg-cyan-500 hover:bg-cyan-400 border border-cyan-200/70 text-[#040914] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3 stroke-[2.5]" />
                      </button>
                    )}
                  </div>

                  {isModeGuideLocked || isRookieTutorialLocked ? (
                    <div className="h-7 sm:h-8 px-2 py-1 bg-amber-950/80 border border-amber-400/60 text-amber-200 text-[10.5px] sm:text-xs font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5 text-amber-300" />
                      <span className="hidden md:inline">
                        {isRookieSummonLocked
                          ? 'สอนเล่น 1/2 · สุ่มตู้ Standard'
                          : isRookieTeamLocked
                            ? 'สอนเล่น 2/2 · จัดทีมให้ครบ'
                            : 'กรุณาเรียนจบ Tutorial ก่อนออก'}
                      </span>
                      <span className="md:hidden">
                        {isRookieSummonLocked ? '1/2' : isRookieTeamLocked ? '2/2' : 'Tutorial'}
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleOpenPanel('HOME')}
                      aria-label="กลับหน้าหลัก Command Center"
                      title="กลับหน้าหลัก Command Center"
                      className="realm-close-btn w-7 h-7 sm:w-8 sm:h-8 bg-[#121F3B] hover:bg-rose-900/90 text-slate-100 border border-sky-400/40 hover:border-rose-400 flex items-center justify-center cursor-pointer shadow-md transition-colors shrink-0"
                    >
                      <X className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>
            </header>

            {/* Full-Width Realm Workspace */}
            <main
              className={`realm-main relative z-10 flex-1 min-h-0 flex flex-col w-full mx-auto pl-safe pr-safe pb-safe ${
                activePanel === 'INVENTORY' || activePanel === 'SHOP'
                  ? 'realm-main-locked max-w-[1680px] 2xl:max-w-[2048px] px-1.5 sm:px-2.5 py-1.5 sm:py-2 overflow-hidden'
                  : activePanel === 'HEROES'
                    ? 'max-w-[1440px] 2xl:max-w-[1640px] px-2.5 sm:px-4 py-2 sm:py-2.5 overflow-y-auto lg:overflow-hidden'
                    : 'max-w-[1440px] 2xl:max-w-[1640px] px-2.5 sm:px-4 py-2 sm:py-2.5 overflow-y-auto'
              }`}
            >
              {activePanel === 'MODES' && (
                <ModesHubView
                  save={save}
                  authSession={authSession}
                  initialMode={initialModeView}
                  forcedTutorialMode={isModeGuideLocked ? modeTut?.activeMode || null : null}
                  forcedGuideStep={modeTut?.guideStep || 0}
                  onAdvanceTutorialStep={handleAdvanceForcedTutorialStep}
                  onCompleteTutorial={handleCompleteForcedTutorial}
                  onGoToBattle={() => handleOpenPanel('BATTLE')}
                  onUpdateSave={(updater) => setSave((prev) => updater(prev))}
                  onLaunchBattle={(cfg) =>
                    triggerSceneTransition(
                      {
                        subtitle: `${cfg.modeTitle} · ${cfg.stageTitle}`,
                        durationMs: 1260,
                        variant: 'STAGE',
                        showReadyBanner: true,
                      },
                      () => setActiveModeBattle(cfg)
                    )
                  }
                  onGoToTeam={() => handleOpenPanel('TEAM')}
                  onOpenLeaderboard={(cat) => openOnlineLeaderboard(cat || 'ARENA')}
                  onOpenAuthModal={() => setShowAuthModal(true)}
                />
              )}

              {activePanel === 'HEROES' && (
                <HeroesView
                  save={save}
                  onLevelUp={handleLevelUp}
                  onEvolve={handleEvolve}
                  onEvolveWithCrystal={handleEvolveWithCrystal}
                  onUpgradeSkill={handleUpgradeSkill}
                  onUpgradeSkillWithModule={handleUpgradeSkillWithModule}
                  onAwaken={handleAwaken}
                  onEquipItem={handleEquipItem}
                  onUpgradeRelic={handleUpgradeRelic}
                  onUpgradeRelicTo={handleUpgradeRelicTo}
                  onAutoEquipRelics={handleAutoEquipHeroRelics}
                  onUnequipAllRelics={handleUnequipAllHeroRelics}
                  onUnlockForm={handleUnlockHeroForm}
                  onToggleForm={handleToggleHeroForm}
                  onTriggerMutekiHenshin={() => setShowMutekiHenshin(true)}
                  focusHeroId={focusHeroId}
                  onConsumeFocusHero={() => setFocusHeroId(null)}
                  onUploadCustomSprite={handleUploadCustomSprite}
                />
              )}

              {activePanel === 'TEAM' && (
                <TeamView
                  save={save}
                  tutorialStep={save.tutorialStep}
                  onUpdateTeam={(nextTeam) =>
                    setSave((prev) => {
                      const cleanTeam = sanitizeTeamMutualExclusion(nextTeam);
                      return {
                        ...prev,
                        teamIds: cleanTeam,
                      };
                    })
                  }
                  onStartBattle={() => {
                    if (save.tutorialStep === 'NEED_TEAM') {
                      const unlockedCount = Object.values(save.heroes).filter((h) => h.unlocked).length;
                      const requiredCount = Math.min(3, unlockedCount);
                      const activeCount = save.teamIds.filter(Boolean).length;
                      if (activeCount < requiredCount) return;
                      soundFx.buff();
                      setSave((prev) => ({
                        ...prev,
                        tutorialStep: 'DONE',
                      }));
                      setShowMoreModal(false);
                      setShowInfiniteDetails(false);
                      triggerSceneTransition(
                        {
                          subtitle: `INFINITE ARENA · FLOOR ${save.infiniteFloor || 1}`,
                          durationMs: 2450,
                          variant: 'STAGE',
                          showReadyBanner: true,
                          playSound: false,
                        },
                        () => {
                          setActivePanel('BATTLE');
                        }
                      );
                      return;
                    }
                    handleOpenPanel('BATTLE');
                  }}
                />
              )}

              {activePanel === 'SUMMON' && (
                <SummonView
                  save={save}
                  initialBannerId={initialSummonBanner}
                  tutorialStep={save.tutorialStep}
                  onSummon={handleSummon}
                  onExchangeStarglitter={handleExchangeStarglitter}
                  onGoToTeam={() => handleOpenPanel('TEAM')}
                />
              )}

              {activePanel === 'INVENTORY' && (
                <InventoryView
                  save={save}
                  onEquipItem={handleEquipItem}
                  onUpgradeRelic={handleUpgradeRelic}
                  onUpgradeRelicTo={handleUpgradeRelicTo}
                  onDismantleItem={handleDismantleItem}
                  onToggleRelicLock={handleToggleRelicLock}
                  onToggleRelicTrash={handleToggleRelicTrash}
                  onBatchSalvageRelics={handleBatchSalvageRelics}
                  onSynthesizeRelic={handleSynthesizeRelic}
                  onCraftResin={handleCraftResin}
                />
              )}

              {activePanel === 'SHOP' && (
                <ShopView
                  save={save}
                  initialCategory={initialShopCategory}
                  onCategoryConsumed={() => setInitialShopCategory(undefined)}
                />
              )}

              {activePanel === 'CODEX' && <CodexView save={save} />}
            </main>
          </div>
        );
      })()}

      {/* MORE MENU MODAL (Opened from bottom-right MORE button) */}
      {showMoreModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pl-safe pr-safe">
          <div className="w-full max-w-md max-h-[94dvh] flex flex-col bg-[#121424] pixel-frame-gold overflow-hidden">
            <div className="compact-modal-header px-4 py-3 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <MoreHorizontal className="w-4 h-4 text-sky-300" />
                <span
                  className="text-sm font-bold text-amber-300 tracking-wider"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  MORE MENU
                </span>
              </div>
              <button
                onClick={() => {
                  soundFx.tap();
                  setShowMoreModal(false);
                }}
                className="min-h-[34px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>ปิด</span>
              </button>
            </div>

            <div className="compact-modal-body p-4 space-y-2.5 overflow-y-auto">
              <button
                onClick={() => {
                  soundFx.tap();
                  setShowMoreModal(false);
                  setShowStarterGuide(true);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-gradient-to-r from-[#242048] to-[#1D243B] hover:brightness-110 text-amber-200 text-xs font-bold pixel-btn flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-300" />
                  <span>คู่มือผู้เล่นใหม่ &amp; วิธีเล่นทุกโหมด</span>
                </span>
                <span className="font-mono text-emerald-300">
                  {rookieRoadmap.completedCount}/{rookieRoadmap.steps.length}
                </span>
              </button>

              <button
                onClick={() => {
                  soundFx.tap();
                  setShowMoreModal(false);
                  setShowMissionsModal(true);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-gradient-to-r from-[#1A2B2A] to-[#1D243B] hover:brightness-110 text-emerald-200 text-xs font-bold pixel-btn flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-emerald-300" />
                  <span>ภารกิจรายวัน / สัปดาห์ / เดือน (Missions)</span>
                </span>
                <span className={`font-mono ${claimableMissionsCount > 0 ? 'text-rose-300 font-bold' : 'text-slate-300'}`}>
                  {claimableMissionsCount > 0 ? `${claimableMissionsCount} READY` : 'QUEST'}
                </span>
              </button>

              <button
                onClick={() => openOnlineLeaderboard('ARENA')}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-[#1D243B] hover:bg-[#27314F] text-amber-200 text-xs font-bold pixel-btn flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>อันดับผู้บัญชาการออนไลน์ (Rankings)</span>
                </span>
                <span className="font-mono text-emerald-300">ONLINE</span>
              </button>

              <button
                onClick={() => openFriendsProfile('FRIENDS')}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-[#1D243B] hover:bg-[#27314F] text-cyan-200 text-xs font-bold pixel-btn flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-300" />
                  <span>เพื่อนออนไลน์ & ตกแต่งโปรไฟล์ (Friends & Profile)</span>
                </span>
                <span className="font-mono text-amber-300">
                  {pendingFriendRequestCount > 0 ? `${pendingFriendRequestCount} NEW` : 'SOCIAL'}
                </span>
              </button>

              <button
                onClick={() => {
                  soundFx.tap();
                  setShowMoreModal(false);
                  setShowRedeemModal(true);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-[#1D243B] hover:bg-[#27314F] text-amber-200 text-xs font-bold pixel-btn flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-amber-300" />
                  <span>Redeem Code (กรอกโค้ดรับรางวัล)</span>
                </span>
                <span className="font-mono text-amber-300">REDEEM</span>
              </button>

              <button
                onClick={() => {
                  soundFx.tap();
                  setShowMoreModal(false);
                  setShowSettingsModal(true);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-gradient-to-r from-[#1D243B] to-[#242048] hover:brightness-110 text-amber-200 text-xs font-bold pixel-btn flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Settings className="w-4 h-4 text-[#D8FF00] shrink-0" />
                  <span className="truncate">การตั้งค่า</span>
                </span>
                <span className="font-mono text-[#D8FF00] shrink-0">SETTINGS</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#252C42]">
                <button
                  onClick={() => {
                    soundFx.tap();
                    returnToTitleWithTransition();
                  }}
                  className="compact-modal-btn min-h-[42px] px-3 py-2 bg-[#23273A] hover:bg-[#2E344D] text-slate-200 text-xs font-bold pixel-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-amber-300" />
                  <span>หน้าไตเติ้ล</span>
                </button>

                {!confirmResetMore ? (
                  <button
                    onClick={() => {
                      soundFx.tap();
                      setConfirmResetMore(true);
                    }}
                    className="compact-modal-btn min-h-[42px] px-3 py-2 bg-rose-950/80 hover:bg-rose-900 text-rose-200 text-xs font-bold pixel-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>รีเซ็ตเซฟใหม่</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      soundFx.tap();
                      handleResetSave();
                      setConfirmResetMore(false);
                      setShowMoreModal(false);
                      setActivePanel('HOME');
                    }}
                    className="compact-modal-btn min-h-[42px] px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold pixel-btn cursor-pointer"
                  >
                    ยืนยันเริ่มเกมใหม่!
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL (Consolidated from MORE MENU) */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pl-safe pr-safe">
          <div className="w-full max-w-md max-h-[94dvh] flex flex-col bg-[#121424] pixel-frame-gold overflow-hidden">
            <div className="compact-modal-header px-4 py-3 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between shrink-0 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Settings className="w-4 h-4 text-[#D8FF00] shrink-0" />
                <span
                  className="text-sm font-bold text-amber-300 tracking-wider truncate"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  การตั้งค่า · SETTINGS
                </span>
              </div>
              <button
                onClick={() => {
                  soundFx.tap();
                  setShowSettingsModal(false);
                }}
                className="min-h-[34px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>ปิด</span>
              </button>
            </div>

            <div className="compact-modal-body p-4 space-y-2.5 overflow-y-auto">
              <PWAInstallButton variant="menu" />

              <button
                onClick={() => {
                  soundFx.tap();
                  setShowMoreGuide((v) => !v);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-[#1D243B] hover:bg-[#27314F] text-slate-200 text-xs font-bold pixel-btn flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Smartphone className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="truncate">วิธีเล่นเต็มจอบน iPad / iPhone Safari</span>
                </span>
                <span className="font-mono text-slate-400 shrink-0">{showMoreGuide ? 'HIDE' : 'VIEW'}</span>
              </button>

              {showMoreGuide && (
                <div className="bg-[#0B0D16] border border-[#2A334D] p-3 text-xs text-slate-300 space-y-1 leading-relaxed">
                  <p>• เปิดผ่าน Safari แล้วกดปุ่ม Share → เลือก <strong className="text-amber-300">Add to Home Screen</strong></p>
                  <p>• ข้อมูลเซฟเกมจะถูกเก็บในเครื่องอัตโนมัติ (Local Save) เล่นต่อได้ทันทีทุกเมื่อ</p>
                </div>
              )}

              <button
                onClick={() => {
                  soundFx.tap();
                  setShowSettingsModal(false);
                  setShowSoundSettings(true);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-[#1D243B] hover:bg-[#27314F] text-amber-200 text-xs font-bold pixel-btn flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <SlidersHorizontal className="w-4 h-4 text-[#D8FF00] shrink-0" />
                  <span className="truncate">ตั้งค่าเสียง (Sound Settings · ลด/เพิ่มทุกเสียง)</span>
                </span>
                <span className="font-mono text-[#D8FF00] whitespace-nowrap shrink-0 tabular-nums">
                  {effectiveSoundSettings.masterEnabled
                    ? `${Math.round(effectiveSoundSettings.masterVolume * 100)}%`
                    : 'MUTED'}
                </span>
              </button>

              <button
                onClick={() => {
                  soundFx.tap();
                  setShowSettingsModal(false);
                  setShowGraphicsSettings(true);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-[#1D243B] hover:bg-[#27314F] text-sky-200 text-xs font-bold pixel-btn flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <MonitorSmartphone className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span className="truncate">ตั้งค่ากราฟิก & ความลื่นไหล</span>
                </span>
                <span className="font-mono text-cyan-300 whitespace-nowrap shrink-0 tabular-nums">
                  {getQualityLabelThai(effectiveGraphicsSettings.quality)} · {effectiveGraphicsSettings.fpsCap} FPS
                </span>
              </button>

              <button
                onClick={() => {
                  soundFx.tap();
                  setShowSettingsModal(false);
                  setShowAuthModal(true);
                }}
                className="compact-modal-btn w-full min-h-[44px] px-4 py-2 bg-[#1D243B] hover:bg-[#27314F] text-cyan-200 text-xs font-bold pixel-btn flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Users className="w-4 h-4 text-[#D8FF00] shrink-0" />
                  <span className="truncate">บัญชีผู้บัญชาการ ({authSession.mode === 'FIREBASE' ? authSession.displayName : 'Guest'})</span>
                </span>
                <span className="font-mono text-emerald-300 shrink-0">
                  {authSession.mode === 'FIREBASE' && authSession.emailVerified ? 'CLOUD' : 'ACCOUNT'}
                </span>
              </button>

              <div className="pt-2 border-t border-[#252C42]">
                <button
                  onClick={() => {
                    soundFx.tap();
                    setShowSettingsModal(false);
                    setShowMoreModal(true);
                  }}
                  className="compact-modal-btn w-full min-h-[42px] px-3 py-2 bg-[#23273A] hover:bg-[#2E344D] text-slate-200 text-xs font-bold pixel-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MoreHorizontal className="w-3.5 h-3.5 text-sky-300" />
                  <span>กลับเมนูเพิ่มเติม</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REDEEM CODE MODAL */}
      {showRedeemModal && (
        <RedeemCodeModal
          save={save}
          onApplySave={(next) => setSave(next)}
          onClose={() => setShowRedeemModal(false)}
        />
      )}

      {/* KAMEN RIDER MY-TH SPECIAL EVENT VIEW */}
      {!MYTHIC_EVENT_DISABLED && showMythicEventModal && (
        <MythicEventView
          save={save}
          onUpdateSave={(updater) => setSave((prev) => updater(prev))}
          onClose={() => {
            if (!modeTut?.activeMode) {
              const returningToInfinite = activePanel === 'BATTLE';
              triggerSceneTransition(
                returningToInfinite
                  ? {
                      subtitle: `INFINITE ARENA · FLOOR ${save.infiniteFloor || 1}`,
                      durationMs: 1180,
                      variant: 'STAGE',
                      showReadyBanner: true,
                      playSound: false,
                    }
                  : {
                      subtitle:
                        activePanel === 'HOME'
                          ? 'RIDER COMMAND CENTER'
                          : MENU_SPACE_META[activePanel as MenuSpaceId].transitionSubtitle,
                      durationMs: 760,
                      playSound: false,
                    },
                () => setShowMythicEventModal(false)
              );
              return;
            }
            setShowMythicEventModal(false);
          }}
          onStartEventBattle={handleStartEventBattle}
          onGoToEventSummon={() => {
            if (!modeTut?.activeMode) {
              triggerSceneTransition(
                {
                  subtitle: MENU_SPACE_META.SUMMON.transitionSubtitle,
                  durationMs: 780,
                  startRiderIndex: 9,
                  playSound: false,
                  showReadyBanner: false,
                },
                () => {
                  setShowMythicEventModal(false);
                  setInitialSummonBanner('MYTHIC');
                  setActivePanel('SUMMON');
                }
              );
              return;
            }
            setShowMythicEventModal(false);
            setInitialSummonBanner('MYTHIC');
            setActivePanel('SUMMON');
          }}
        />
      )}

      {/* DAILY / WEEKLY / MONTHLY MISSIONS MODAL */}
      <MissionsModal
        open={showMissionsModal}
        save={save}
        onUpdateSave={(updater) => setSave((prev) => updater(prev))}
        onClose={() => setShowMissionsModal(false)}
        onNavigate={(target) => {
          if (target === 'BATTLE') {
            handleOpenPanel('BATTLE');
          } else if (target === 'SUMMON' || target === 'HEROES' || target === 'INVENTORY') {
            handleOpenPanel(target);
          } else {
            setInitialModeView(target);
            handleOpenPanel('MODES');
          }
        }}
      />

      {/* HYPER MUTEKI HENSHIN TRANSFORMATION & UNLOCK SEQUENCE */}
      {showMutekiHenshin && (
        <MutekiHenshinCutscene
          alreadyUnlocked={Boolean(save.heroes['PR-020M']?.unlocked)}
          soundEnabled={save.soundEnabled}
          onComplete={handleCompleteMutekiHenshin}
          onCancel={() => setShowMutekiHenshin(false)}
        />
      )}

      {/* SHARED MODE BATTLE ARENA MODAL */}
      {activeModeBattle && (
        <ModeBattleModal
          save={save}
          config={{
            ...activeModeBattle,
            onFinish: (res) => {
              const finishFn = activeModeBattle.onFinish;
              const modeSubtitle = activeModeBattle.modeTitle;
              triggerSceneTransition(
                { subtitle: `RETURNING · ${modeSubtitle}`, durationMs: 880, playSound: false, showReadyBanner: false },
                () => {
                  finishFn(res);
                  setActiveModeBattle(null);
                }
              );
            },
            onCancel: () => {
              const cancelFn = activeModeBattle.onCancel;
              const modeSubtitle = activeModeBattle.modeTitle;
              triggerSceneTransition(
                { subtitle: `RETURNING · ${modeSubtitle}`, durationMs: 860, playSound: false, showReadyBanner: false },
                () => {
                  cancelFn();
                  setActiveModeBattle(null);
                }
              );
            },
          }}
        />
      )}

      {/* FORCED MODE UNLOCK ALERT MODAL (No Skip/Close — Forces Player Into New Mode Tutorial) */}
      {isModeAlertOpen && modeTut?.activeMode && (() => {
        const def = MODE_UNLOCK_MAP[modeTut.activeMode];
        if (!def) return null;
        return (
          <div className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 pl-safe pr-safe">
            <div className="compact-modal-body w-full max-w-md max-h-[94dvh] overflow-y-auto bg-[#121528] pixel-frame-gold p-4 sm:p-6 space-y-2.5 sm:space-y-4 text-center shadow-[0_0_40px_rgba(251,191,36,0.35)]">
              <div className="w-11 h-11 sm:w-14 sm:h-14 mx-auto bg-amber-500/15 border-2 border-amber-400 flex items-center justify-center">
                <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300 animate-pulse" />
              </div>

              <div className="space-y-1">
                <div className="inline-block px-2.5 py-0.5 bg-amber-950/90 border border-amber-400/70 text-[10.5px] sm:text-[11px] font-mono font-bold text-amber-300">
                  MODE UNLOCKED! · COMMANDER LV {def.requiredLevel}
                </div>
                <h2
                  className="text-lg sm:text-2xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {def.unlockHeadline}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {def.unlockSummary}
                </p>
              </div>

              <div className="bg-[#0B0E1A] border border-cyan-500/40 px-3 py-1.5 sm:py-2 text-xs font-mono text-cyan-200">
                🎁 โบนัสจบการสอน: <strong className="text-amber-300">+{def.rewardGems} Gems</strong>
              </div>

              <button
                onClick={handleEnterForcedModeTutorial}
                className="compact-modal-btn w-full min-h-[44px] px-5 py-2 bg-gradient-to-r from-[#D9B675] via-[#FDE68A] to-[#D9B675] hover:brightness-105 text-[#090B14] font-bold text-xs sm:text-sm pixel-btn cursor-pointer"
              >
                ไปยังโหมด {def.title} เพื่อรับการสอน →
              </button>
            </div>
          </div>
        );
      })()}

      {/* ACCOUNT / LOGIN MODAL */}
      <AuthModal
        open={showAuthModal}
        session={authSession}
        syncStatus={syncStatus}
        syncError={syncError}
        onClose={() => setShowAuthModal(false)}
        onEnterAsGuest={() => {
          setSavedGuestPreference(true);
          setGuestMode(true);
        }}
        onEnterGameNow={() => {
          setShowAuthModal(false);
        }}
        onManualCloudSync={handleManualCloudSync}
      />

      {/* SOUND SETTINGS MODAL */}
      <SoundSettingsModal
        open={showSoundSettings}
        settings={effectiveSoundSettings}
        onChange={handleUpdateSoundSettings}
        onClose={() => setShowSoundSettings(false)}
      />

      {/* ROOKIE COMMANDER STARTER GUIDE MODAL */}
      <StarterGuideModal
        open={showStarterGuide}
        save={save}
        onClose={() => setShowStarterGuide(false)}
        onNavigate={(panel: GuideTargetPanel) => handleOpenPanel(panel)}
      />

      {/* GLOBAL ONLINE LEADERBOARD MODAL */}
      <OnlineLeaderboardModal
        open={showOnlineLeaderboard}
        initialCategory={leaderboardCategory}
        save={save}
        authSession={authSession}
        onClose={() => setShowOnlineLeaderboard(false)}
        onRenamePlayer={(nextName) => {
          setSave((prev) => ({
            ...prev,
            playerName: nextName.slice(0, 64) || 'Commander',
          }));
        }}
        onOpenAuthModal={() => {
          setShowOnlineLeaderboard(false);
          setShowAuthModal(true);
        }}
        onOpenFriendsProfile={(tab) => openFriendsProfile(tab || 'CUSTOMIZE')}
        onLaunchFriendlyDuel={handleLaunchFriendlyDuel}
      />

      {/* ONLINE FRIENDS & PROFILE CUSTOMIZATION MODAL */}
      <FriendsAndProfileModal
        open={showFriendsProfileModal}
        initialTab={friendsProfileTab}
        save={save}
        authSession={authSession}
        onClose={() => setShowFriendsProfileModal(false)}
        onSaveProfile={handleSaveProfileCustomization}
        onOpenAuthModal={() => {
          setShowFriendsProfileModal(false);
          setShowAuthModal(true);
        }}
        onLaunchFriendlyDuel={handleLaunchFriendlyDuel}
        onPendingCountChange={setPendingFriendRequestCount}
      />

      {/* SEVEN KNIGHTS-INSPIRED RIDER GEM FARMING MODAL */}
      <RiderGemFarmingModal
        open={showPatrolModal}
        save={save}
        nowTs={patrolNowTs}
        onClose={() => setShowPatrolModal(false)}
        onSelectStage={handleSelectPatrolStage}
        onTogglePatrol={handleTogglePatrol}
        onExchangeCapsules={handleExchangeCapsules}
        onRunSinglePatrol={handleRunSinglePatrol}
        onDismissOfflineReport={handleDismissOfflineReport}
      />

      </div>
      )}
      <GraphicsSettingsModal
        open={showGraphicsSettings}
        settings={effectiveGraphicsSettings}
        onChange={handleUpdateGraphicsSettings}
        onPreviewTransition={handlePreviewTransition}
        onClose={() => setShowGraphicsSettings(false)}
      />
      <OfflineIndicator />
      <SceneTransition
        config={sceneTransition}
        onMidpoint={() => {
          const action = transitionMidpointActionRef.current;
          transitionMidpointActionRef.current = null;
          if (action) action();
        }}
        onComplete={() => {
          transitionActiveRef.current = false;
          transitionMidpointActionRef.current = null;
          setSceneTransition(null);
        }}
      />
    </LandscapeGuard>
  );
}

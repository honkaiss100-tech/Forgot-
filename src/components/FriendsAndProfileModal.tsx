import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  Edit3,
  Image as ImageIcon,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  Swords,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { isCharLocked } from '../data/contentLocks';
import {
  PROFILE_BANNERS,
  PROFILE_FRAMES,
  PROFILE_TITLES,
  isProfileFrameUnlocked,
} from '../data/profileData';
import { AuthSession } from '../services/authService';
import {
  FriendOverviewData,
  acceptFriendRequest,
  fetchFriendsOverview,
  rejectOrCancelFriendRequest,
  removeFriend,
  searchOnlinePlayers,
  sendFriendRequest,
} from '../services/friendService';
import {
  OnlinePlayerSnapshot,
  buildLocalOnlineSnapshot,
  formatFriendCode,
  syncOnlinePlayerSnapshot,
} from '../services/onlineService';
import { CommanderProfileState, PlayerSaveState } from '../types/game';
import { soundFx } from '../utils/soundFx';
import { CommanderProfileCard } from './CommanderProfileCard';
import { PixelSprite } from './PixelSprite';

export type FriendsProfileTab = 'FRIENDS' | 'ADD' | 'CUSTOMIZE';

interface FriendsAndProfileModalProps {
  open: boolean;
  initialTab?: FriendsProfileTab;
  save: PlayerSaveState;
  authSession: AuthSession;
  onClose: () => void;
  onSaveProfile: (nextName: string, nextProfile: CommanderProfileState) => Promise<void> | void;
  onOpenAuthModal: () => void;
  onLaunchFriendlyDuel: (opponent: OnlinePlayerSnapshot) => void;
  onPendingCountChange?: (count: number) => void;
}

function extractReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      return parsed.error;
    }
  } catch {
    // non-json error
  }
  return raw || 'ไม่สามารถดำเนินการได้ในขณะนี้';
}

export const FriendsAndProfileModal: React.FC<FriendsAndProfileModalProps> = ({
  open,
  initialTab = 'FRIENDS',
  save,
  authSession,
  onClose,
  onSaveProfile,
  onOpenAuthModal,
  onLaunchFriendlyDuel,
  onPendingCountChange,
}) => {
  const [tab, setTab] = useState<FriendsProfileTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [overview, setOverview] = useState<FriendOverviewData>({
    friends: [],
    friendshipsByUid: {},
    incomingRequests: [],
    outgoingRequests: [],
  });
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<OnlinePlayerSnapshot[]>([]);
  const [searching, setSearching] = useState(false);
  const [inspectPlayer, setInspectPlayer] = useState<OnlinePlayerSnapshot | null>(null);
  const [copiedMyCode, setCopiedMyCode] = useState(false);

  // Customize form drafts
  const [draftName, setDraftName] = useState('Commander');
  const [draftBio, setDraftBio] = useState('');
  const [draftAvatarId, setDraftAvatarId] = useState('PR-001');
  const [draftBannerId, setDraftBannerId] = useState('banner-cyber-grid');
  const [draftFrameId, setDraftFrameId] = useState('frame-default');
  const [draftTitleId, setDraftTitleId] = useState('title-rookie');
  const [draftShowcase, setDraftShowcase] = useState<string[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);

  const isVerifiedOnline = Boolean(
    authSession.mode === 'FIREBASE' && authSession.uid && authSession.emailVerified
  );
  const myFriendCode = formatFriendCode(authSession.uid);

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setErrorMsg(null);
    setInspectPlayer(null);
    const resolvedName =
      save.playerName && save.playerName !== 'Commander'
        ? save.playerName
        : authSession.displayName || 'Commander';
    setDraftName(resolvedName);
    setDraftBio(save.profile?.bio || 'พร้อมร่วมศึกข้ามมิติกับเหล่าไรเดอร์!');
    setDraftAvatarId(
      save.profile?.avatarCharId && CHARACTER_MAP[save.profile.avatarCharId]
        ? save.profile.avatarCharId
        : save.teamIds.find((id): id is string => Boolean(id && CHARACTER_MAP[id])) || 'PR-001'
    );
    setDraftBannerId(save.profile?.bannerId || 'banner-cyber-grid');
    setDraftFrameId(save.profile?.frameId || save.arena.equippedCosmeticId || 'frame-default');
    setDraftTitleId(save.profile?.titleId || 'title-rookie');
    setDraftShowcase(
      save.profile?.showcaseCharIds?.length
        ? save.profile.showcaseCharIds
        : save.teamIds.filter((id): id is string => Boolean(id && CHARACTER_MAP[id])).slice(0, 3)
    );
  }, [open, initialTab, save, authSession.displayName]);

  const loadSocialData = useCallback(
    async (withSync = false) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        if (withSync && authSession.mode === 'FIREBASE' && authSession.emailVerified) {
          await syncOnlinePlayerSnapshot(authSession, save);
        }
        if (authSession.mode === 'FIREBASE' && authSession.uid && authSession.emailVerified) {
          const data = await fetchFriendsOverview(authSession.uid);
          setOverview(data);
          onPendingCountChange?.(data.incomingRequests.length);
        } else {
          setOverview({
            friends: [],
            friendshipsByUid: {},
            incomingRequests: [],
            outgoingRequests: [],
          });
        }
        const players = await searchOnlinePlayers(searchText, authSession.uid);
        setSearchResults(players);
      } catch (err) {
        setErrorMsg(extractReadableError(err));
      } finally {
        setLoading(false);
      }
    },
    [authSession, save, searchText, onPendingCountChange]
  );

  useEffect(() => {
    if (!open) return;
    void loadSocialData(true);
    // Load when opening or switching account identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, authSession.uid, authSession.emailVerified]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (inspectPlayer) setInspectPlayer(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, inspectPlayer, onClose]);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSearching(true);
    setErrorMsg(null);
    try {
      const players = await searchOnlinePlayers(searchText, authSession.uid);
      setSearchResults(players);
    } catch (err) {
      setErrorMsg(extractReadableError(err));
    } finally {
      setSearching(false);
    }
  };

  const handleSendFriendRequest = async (target: OnlinePlayerSnapshot) => {
    if (!isVerifiedOnline) {
      onClose();
      onOpenAuthModal();
      return;
    }
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const res = await sendFriendRequest(authSession, save, target);
      if (res === 'AUTO_ACCEPTED') {
        showTempNotice(`คุณและ ${target.displayName} เป็นเพื่อนกันเรียบร้อยแล้ว!`);
      } else if (res === 'ALREADY_FRIENDS') {
        showTempNotice(`คุณเป็นเพื่อนกับ ${target.displayName} อยู่แล้ว`);
      } else {
        showTempNotice(`ส่งคำขอเป็นเพื่อนถึง ${target.displayName} แล้ว`);
      }
      await loadSocialData(false);
    } catch (err) {
      setErrorMsg(extractReadableError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleAcceptRequest = async (reqId: string) => {
    const req = overview.incomingRequests.find((r) => r.requestId === reqId);
    if (!req) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      await acceptFriendRequest(authSession, req);
      showTempNotice(`รับ ${req.fromName} เป็นเพื่อนเรียบร้อยแล้ว!`);
      await loadSocialData(false);
    } catch (err) {
      setErrorMsg(extractReadableError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectOrCancel = async (requestId: string, msg: string) => {
    setActionBusy(true);
    setErrorMsg(null);
    try {
      await rejectOrCancelFriendRequest(requestId);
      showTempNotice(msg);
      await loadSocialData(false);
    } catch (err) {
      setErrorMsg(extractReadableError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveFriend = async (friend: OnlinePlayerSnapshot) => {
    if (!authSession.uid) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      await removeFriend(authSession.uid, friend.uid);
      if (inspectPlayer?.uid === friend.uid) setInspectPlayer(null);
      showTempNotice(`ลบ ${friend.displayName} ออกจากรายชื่อเพื่อนแล้ว`);
      await loadSocialData(false);
    } catch (err) {
      setErrorMsg(extractReadableError(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveCustomProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = draftName.trim().slice(0, 32) || 'Commander';
    const nextProfile: CommanderProfileState = {
      avatarCharId: draftAvatarId,
      bannerId: draftBannerId,
      frameId: draftFrameId,
      titleId: draftTitleId,
      bio: draftBio.trim().slice(0, 120) || 'พร้อมร่วมศึกข้ามมิติกับเหล่าไรเดอร์!',
      showcaseCharIds: draftShowcase.slice(0, 3),
    };
    setSavingProfile(true);
    setErrorMsg(null);
    try {
      await onSaveProfile(cleanedName, nextProfile);
      soundFx.buff();
      showTempNotice('บันทึกและอัปเดตโปรไฟล์ขึ้นออนไลน์เรียบร้อยแล้ว!');
    } catch (err) {
      setErrorMsg(extractReadableError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleShowcaseRider = (charId: string) => {
    soundFx.tap();
    setDraftShowcase((prev) => {
      if (prev.includes(charId)) return prev.filter((id) => id !== charId);
      if (prev.length >= 3) return [...prev.slice(1), charId];
      return [...prev, charId];
    });
  };

  const previewSnapshot = useMemo(() => {
    const draftSave: PlayerSaveState = {
      ...save,
      playerName: draftName.trim() || save.playerName || 'Commander',
      profile: {
        avatarCharId: draftAvatarId,
        bannerId: draftBannerId,
        frameId: draftFrameId,
        titleId: draftTitleId,
        bio: draftBio.trim() || 'พร้อมร่วมศึกข้ามมิติกับเหล่าไรเดอร์!',
        showcaseCharIds: draftShowcase,
      },
    };
    return buildLocalOnlineSnapshot(authSession, draftSave);
  }, [
    save,
    authSession,
    draftName,
    draftAvatarId,
    draftBannerId,
    draftFrameId,
    draftTitleId,
    draftBio,
    draftShowcase,
  ]);

  const outgoingToUids = useMemo(
    () => new Set(overview.outgoingRequests.map((r) => r.toUid)),
    [overview.outgoingRequests]
  );
  const incomingFromMap = useMemo(
    () => Object.fromEntries(overview.incomingRequests.map((r) => [r.fromUid, r])),
    [overview.incomingRequests]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pl-safe pr-safe"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#0B0E1A] pixel-frame-gold overflow-hidden text-[#F1EDE4]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#151833] border-b-2 border-[#090A0F] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-5 h-5 text-cyan-300 shrink-0" />
            <div className="min-w-0">
              <h2
                className="text-sm sm:text-base font-bold text-amber-300 truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                SOCIAL & PROFILE · เพื่อนออนไลน์ & ตกแต่งโปรไฟล์
              </h2>
              <div className="text-[10px] font-mono text-slate-300 flex flex-wrap items-center gap-2">
                <span>
                  เพื่อน: <strong className="text-emerald-300">{overview.friends.length}</strong> คน
                </span>
                <span>·</span>
                <button
                  type="button"
                  onClick={async () => {
                    if (!navigator.clipboard) return;
                    try {
                      await navigator.clipboard.writeText(myFriendCode);
                      soundFx.tap();
                      setCopiedMyCode(true);
                      window.setTimeout(() => setCopiedMyCode(false), 1800);
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1 text-cyan-200 hover:text-cyan-100 cursor-pointer"
                >
                  <span>โค้ดของคุณ: {myFriendCode}</span>
                  {copiedMyCode ? (
                    <Check className="w-3 h-3 text-emerald-300" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                void loadSocialData(true);
              }}
              disabled={loading}
              className="min-h-[34px] px-2.5 bg-[#1E2747] hover:bg-[#2A3764] border border-cyan-400/50 text-cyan-200 text-xs font-mono font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">รีเฟรช</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onClose();
              }}
              className="min-h-[34px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>ปิด</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 py-2 bg-[#0E1324] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setTab('FRIENDS');
            }}
            className={`min-h-[36px] px-3 py-1 text-xs font-mono font-bold border inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
              tab === 'FRIENDS'
                ? 'bg-amber-400 text-[#090B14] border-amber-200'
                : 'bg-[#141A30] hover:bg-[#1D2542] text-slate-300 border-white/10'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>เพื่อนของฉัน ({overview.friends.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setTab('ADD');
            }}
            className={`relative min-h-[36px] px-3 py-1 text-xs font-mono font-bold border inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
              tab === 'ADD'
                ? 'bg-amber-400 text-[#090B14] border-amber-200'
                : 'bg-[#141A30] hover:bg-[#1D2542] text-slate-300 border-white/10'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>เพิ่มเพื่อน & คำขอ</span>
            {overview.incomingRequests.length > 0 && (
              <span className="px-1.5 py-0.2 bg-rose-600 text-white text-[9.5px] font-bold">
                {overview.incomingRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setTab('CUSTOMIZE');
            }}
            className={`min-h-[36px] px-3 py-1 text-xs font-mono font-bold border inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
              tab === 'CUSTOMIZE'
                ? 'bg-amber-400 text-[#090B14] border-amber-200'
                : 'bg-[#141A30] hover:bg-[#1D2542] text-slate-300 border-white/10'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>ตกแต่งโปรไฟล์ของฉัน</span>
          </button>
        </div>

        {/* Notices / Auth Gate Banner */}
        {!isVerifiedOnline && tab !== 'CUSTOMIZE' && (
          <div className="px-3.5 py-2 bg-amber-950/60 border-b border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-amber-200 shrink-0">
            <span>
              เข้าสู่ระบบ Google (และยืนยันบัญชี) เพื่อเพิ่มเพื่อน รับคำขอ และท้าประลองเพื่อนออนไลน์
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onClose();
                onOpenAuthModal();
              }}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-[#090B14] font-bold pixel-btn cursor-pointer"
            >
              เข้าสู่ระบบ Google
            </button>
          </div>
        )}

        {notice && (
          <div className="px-3.5 py-2 bg-emerald-950/80 border-b border-emerald-400/50 text-emerald-200 text-xs font-mono shrink-0">
            {notice}
          </div>
        )}

        {errorMsg && (
          <div className="px-3.5 py-2 bg-rose-950/75 border-b border-rose-500/40 text-rose-200 text-[11px] font-mono flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
            <span className="break-words">{errorMsg}</span>
          </div>
        )}

        {/* Body Content */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 min-h-0 space-y-4">
          {tab === 'FRIENDS' && (
            <div className="space-y-3">
              {/* Self Profile Quick Card */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>การ์ดโปรไฟล์ของคุณ (ที่เพื่อนและผู้เล่นอื่นมองเห็น)</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setTab('CUSTOMIZE');
                    }}
                    className="text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> แก้ไขโปรไฟล์
                  </button>
                </div>
                <CommanderProfileCard player={previewSnapshot} isSelf compact />
              </div>

              {/* Friends List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <h3 className="text-xs font-mono font-bold text-emerald-300">
                    รายชื่อเพื่อน ({overview.friends.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setTab('ADD');
                    }}
                    className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" /> ค้นหา / เพิ่มเพื่อน
                  </button>
                </div>

                {overview.friends.length === 0 ? (
                  <div className="bg-[#101529] border border-white/10 p-6 text-center space-y-2">
                    <p className="text-xs font-mono text-slate-300">
                      ยังไม่มีเพื่อนในรายชื่อ — กด “เพิ่มเพื่อน & คำขอ” เพื่อค้นหาเพื่อนจากชื่อหรือ Friend Code ได้เลย!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {overview.friends.map((friend) => (
                      <CommanderProfileCard
                        key={friend.uid}
                        player={friend}
                        isFriend
                        compact
                        actionBusy={actionBusy}
                        onFriendlyDuel={() => {
                          onClose();
                          onLaunchFriendlyDuel(friend);
                        }}
                        onRemoveFriend={() => void handleRemoveFriend(friend)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'ADD' && (
            <div className="space-y-4">
              {/* Incoming Requests */}
              {overview.incomingRequests.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-xs font-mono font-bold text-amber-300">
                    คำขอเป็นเพื่อนที่ได้รับ ({overview.incomingRequests.length})
                  </h3>
                  <div className="space-y-1.5">
                    {overview.incomingRequests.map((req) => {
                      const av = CHARACTER_MAP[req.fromAvatarId] || CHARACTERS[0];
                      return (
                        <div
                          key={req.requestId}
                          className="bg-[#121933] border border-amber-400/50 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 bg-[#0A0E1C] border border-white/20 flex items-center justify-center shrink-0">
                              <PixelSprite character={av} mode="BATTLE" anim="IDLE" size={34} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{req.fromName}</div>
                              <div className="text-[10px] text-slate-300">
                                LV {req.fromLevel} · PWR {req.fromPower.toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => void handleAcceptRequest(req.requestId)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <UserCheck className="w-3.5 h-3.5" /> ยอมรับ
                            </button>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                void handleRejectOrCancel(req.requestId, `ปฏิเสธคำขอจาก ${req.fromName} แล้ว`)
                              }
                              className="px-2.5 py-1.5 bg-rose-900 hover:bg-rose-800 text-rose-100 text-[11px] cursor-pointer disabled:opacity-50"
                            >
                              ปฏิเสธ
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Outgoing Requests */}
              {overview.outgoingRequests.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-xs font-mono font-bold text-sky-300">
                    คำขอที่รอตอบรับ ({overview.outgoingRequests.length})
                  </h3>
                  <div className="space-y-1">
                    {overview.outgoingRequests.map((req) => (
                      <div
                        key={req.requestId}
                        className="bg-[#10162A] border border-white/15 px-3 py-2 flex items-center justify-between gap-2 text-xs font-mono"
                      >
                        <span className="truncate text-slate-200">
                          ส่งคำขอถึง <strong className="text-amber-200">{req.toName}</strong> (รอตอบรับ)
                        </span>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() =>
                            void handleRejectOrCancel(req.requestId, `ยกเลิกคำขอถึง ${req.toName} แล้ว`)
                          }
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10.5px] cursor-pointer shrink-0"
                        >
                          ยกเลิกคำขอ
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Search Bar */}
              <section className="space-y-2.5">
                <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="ค้นหาชื่อผู้บัญชาการ หรือ Friend Code (เช่น PR-XXXX)..."
                      className="w-full h-9 pl-8 pr-3 bg-[#12182D] border border-cyan-500/40 text-xs font-mono text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searching}
                    className="h-9 px-4 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold pixel-btn cursor-pointer disabled:opacity-50"
                  >
                    {searching ? 'กำลังค้นหา...' : 'ค้นหา'}
                  </button>
                </form>

                <div className="text-[11px] font-mono text-slate-400">
                  ผู้เล่นออนไลน์ในเซิร์ฟเวอร์ ({searchResults.length} คน) — กดดูโปรไฟล์หรือส่งคำขอเป็นเพื่อนได้ทันที
                </div>

                {searchResults.length === 0 ? (
                  <div className="bg-[#101529] border border-white/10 p-5 text-center text-xs font-mono text-slate-400">
                    ไม่พบผู้เล่นที่ตรงกับคำค้นหา
                  </div>
                ) : (
                  <div className="space-y-2">
                    {searchResults.map((player) => {
                      const isFriend = Boolean(overview.friendshipsByUid[player.uid]);
                      const isPendingOut = outgoingToUids.has(player.uid);
                      const incomingReq = incomingFromMap[player.uid];
                      const av = CHARACTER_MAP[player.profileAvatarId] || CHARACTERS[0];

                      return (
                        <div
                          key={player.uid}
                          className="bg-[#11172E] border border-white/12 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-11 h-11 bg-[#090D1A] border border-white/20 flex items-center justify-center shrink-0">
                              <PixelSprite character={av} mode="BATTLE" anim="IDLE" size={38} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-white truncate">{player.displayName}</span>
                                <span className="text-[9.5px] text-cyan-300">{player.friendCode}</span>
                                <span className="text-[9.5px] text-amber-300">LV {player.commanderLevel}</span>
                              </div>
                              <div className="text-[10px] text-slate-300 truncate">
                                {player.profileTitle} · PWR {player.teamPower.toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                soundFx.tap();
                                setInspectPlayer(player);
                              }}
                              className="px-2.5 py-1.5 bg-[#1B2444] hover:bg-[#25315B] border border-white/15 text-slate-200 text-[11px] cursor-pointer"
                            >
                              ดูโปรไฟล์
                            </button>

                            {isFriend ? (
                              <span className="px-2.5 py-1.5 bg-emerald-950/80 border border-emerald-400/50 text-emerald-300 text-[11px] inline-flex items-center gap-1">
                                <UserCheck className="w-3 h-3" /> เพื่อนแล้ว
                              </span>
                            ) : incomingReq ? (
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => void handleAcceptRequest(incomingReq.requestId)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold pixel-btn cursor-pointer"
                              >
                                ตอบรับคำขอ
                              </button>
                            ) : isPendingOut ? (
                              <span className="px-2.5 py-1.5 bg-slate-800 border border-slate-600 text-slate-300 text-[11px]">
                                รอตอบรับ
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => void handleSendFriendRequest(player)}
                                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <UserPlus className="w-3.5 h-3.5" /> เพิ่มเพื่อน
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === 'CUSTOMIZE' && (
            <form onSubmit={handleSaveCustomProfile} className="space-y-4">
              {/* Live Profile Card Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-amber-300">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> ตัวอย่างการ์ดโปรไฟล์ของคุณแบบเรียลไทม์
                  </span>
                </div>
                <CommanderProfileCard player={previewSnapshot} isSelf />
              </div>

              {/* Name & Bio */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#101628] border border-white/10 p-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-slate-200 block">
                    ชื่อผู้บัญชาการ (แสดงในอันดับและเพื่อน)
                  </label>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={32}
                    placeholder="ชื่อผู้บัญชาการ"
                    className="w-full h-9 px-2.5 bg-[#090C18] border border-amber-400/50 text-xs font-mono text-white outline-none focus:border-amber-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-slate-200 block">
                    คำแนะนำตัว / สเตตัสโปรไฟล์
                  </label>
                  <input
                    type="text"
                    value={draftBio}
                    onChange={(e) => setDraftBio(e.target.value)}
                    maxLength={80}
                    placeholder="เช่น ท้าประลองได้ทุกเวลา!"
                    className="w-full h-9 px-2.5 bg-[#090C18] border border-cyan-400/40 text-xs font-mono text-white outline-none focus:border-cyan-300"
                  />
                </div>
              </div>

              {/* Avatar Rider Selection */}
              <section className="space-y-2 bg-[#101628] border border-white/10 p-3">
                <div className="text-xs font-mono font-bold text-cyan-300">
                  อวตารไรเดอร์ประจำตัว (Avatar Rider)
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 md:grid-cols-8 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {CHARACTERS.filter((ch) => !isCharLocked(ch.id)).map((ch) => {
                    const selected = draftAvatarId === ch.id;
                    const unlocked = Boolean(save.heroes[ch.id]?.unlocked);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          soundFx.tap();
                          setDraftAvatarId(ch.id);
                        }}
                        className={`p-1.5 border flex flex-col items-center gap-0.5 cursor-pointer transition ${
                          selected
                            ? 'bg-amber-950/70 border-amber-400 ring-1 ring-amber-300'
                            : 'bg-[#0B0E1A] border-white/10 hover:border-white/30'
                        }`}
                      >
                        <PixelSprite character={ch} mode="BATTLE" anim="IDLE" size={38} />
                        <span className="text-[8.5px] font-mono text-slate-200 truncate w-full text-center">
                          {ch.name.replace('Kamen Rider ', '')}
                        </span>
                        {unlocked && (
                          <span className="text-[7px] font-mono text-emerald-300">OWNED</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Banner Selection */}
              <section className="space-y-2 bg-[#101628] border border-white/10 p-3">
                <div className="text-xs font-mono font-bold text-amber-300 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" /> แบนเนอร์พื้นหลัง (Profile Banner)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PROFILE_BANNERS.map((banner) => {
                    const selected = draftBannerId === banner.id;
                    return (
                      <button
                        key={banner.id}
                        type="button"
                        onClick={() => {
                          soundFx.tap();
                          setDraftBannerId(banner.id);
                        }}
                        className={`relative h-14 overflow-hidden border text-left p-2 flex flex-col justify-end cursor-pointer ${
                          selected
                            ? 'border-amber-400 ring-1 ring-amber-300'
                            : 'border-white/15 hover:border-white/40'
                        }`}
                      >
                        {banner.imageUrl ? (
                          <img
                            src={banner.imageUrl}
                            alt={banner.name}
                            className="absolute inset-0 w-full h-full object-cover opacity-50"
                          />
                        ) : (
                          <div
                            className={`absolute inset-0 bg-gradient-to-br ${banner.gradientClass}`}
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                        <span className="relative z-10 text-[10px] font-mono font-bold text-white truncate">
                          {banner.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Frame & Title */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <section className="space-y-2 bg-[#101628] border border-white/10 p-3">
                  <div className="text-xs font-mono font-bold text-fuchsia-300">
                    กรอบโปรไฟล์ (Profile Frame)
                  </div>
                  <div className="space-y-1.5">
                    {PROFILE_FRAMES.map((frame) => {
                      const unlocked = isProfileFrameUnlocked(frame, save);
                      const selected = draftFrameId === frame.id;
                      return (
                        <button
                          key={frame.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            if (!unlocked) return;
                            soundFx.tap();
                            setDraftFrameId(frame.id);
                          }}
                          className={`w-full px-2.5 py-2 border-2 flex items-center justify-between text-xs font-mono cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            selected
                              ? `${frame.borderClass} bg-[#18213D]`
                              : `${frame.borderClass} bg-[#0B0E1A]/80`
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className={`px-1.5 py-0.5 text-[9px] font-bold border ${frame.badgeBgClass}`}>
                              {frame.badge}
                            </span>
                            <span className="text-slate-100">{frame.name}</span>
                          </div>
                          {!unlocked ? (
                            <span className="text-[9.5px] text-amber-300 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Arena Shop
                            </span>
                          ) : selected ? (
                            <Check className="w-4 h-4 text-emerald-300" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-2 bg-[#101628] border border-white/10 p-3">
                  <div className="text-xs font-mono font-bold text-emerald-300 inline-flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> ฉายาผู้บัญชาการ (Commander Title)
                  </div>
                  <div className="space-y-1.5">
                    {PROFILE_TITLES.map((t) => {
                      const unlocked = t.isUnlocked(save);
                      const selected = draftTitleId === t.id || draftTitleId === t.label;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            if (!unlocked) return;
                            soundFx.tap();
                            setDraftTitleId(t.id);
                          }}
                          className={`w-full px-2.5 py-2 border flex items-center justify-between gap-2 text-left text-xs font-mono cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            selected
                              ? 'bg-emerald-950/50 border-emerald-400'
                              : 'bg-[#0B0E1A] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{t.label}</div>
                            <div className="text-[9.5px] text-slate-400 truncate">{t.desc}</div>
                          </div>
                          {!unlocked ? (
                            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          ) : selected ? (
                            <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Showcase Riders */}
              <section className="space-y-2 bg-[#101628] border border-white/10 p-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-amber-300">
                    ไรเดอร์โชว์เคสบนการ์ดโปรไฟล์ (เลือกสูงสุด 3 ตัว)
                  </span>
                  <span className="text-slate-300">{draftShowcase.length}/3</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CHARACTERS.filter((ch) => !isCharLocked(ch.id) && (save.heroes[ch.id]?.unlocked || draftShowcase.includes(ch.id))).map((ch) => {
                    const active = draftShowcase.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleShowcaseRider(ch.id)}
                        className={`px-2 py-1 border text-[10px] font-mono inline-flex items-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-[#090B14] border-amber-200 font-bold'
                            : 'bg-[#0B0E1A] text-slate-300 border-white/15 hover:border-white/35'
                        }`}
                      >
                        <span>{ch.name.replace('Kamen Rider ', '')}</span>
                      </button>
                    );
                  })}
                  {CHARACTERS.every((ch) => !save.heroes[ch.id]?.unlocked) && (
                    <span className="text-[11px] font-mono text-slate-400">
                      สุ่มหรือปลดล็อกไรเดอร์ก่อนเพื่อเลือกโชว์เคสบนโปรไฟล์
                    </span>
                  )}
                </div>
              </section>

              {/* Save Profile Button */}
              <div className="sticky bottom-0 pt-2 bg-[#0B0E1A]/95 border-t border-white/10 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[42px] px-5 py-2 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-105 text-[#090B14] font-bold text-xs sm:text-sm pixel-btn inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {savingProfile
                      ? 'กำลังบันทึก...'
                      : isVerifiedOnline
                        ? 'บันทึก & ซิงค์โปรไฟล์ขึ้นออนไลน์'
                        : 'บันทึกโปรไฟล์ (ในเครื่อง)'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Inspect Other Player Sub-Modal */}
        {inspectPlayer && (
          <div
            className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-3"
            onClick={(e) => {
              if (e.target === e.currentTarget) setInspectPlayer(null);
            }}
          >
            <div className="w-full max-w-xl bg-[#0B0E1A] pixel-frame-gold p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-amber-300 inline-flex items-center gap-1.5">
                  <Swords className="w-4 h-4" /> โปรไฟล์ผู้บัญชาการออนไลน์
                </span>
                <button
                  type="button"
                  onClick={() => setInspectPlayer(null)}
                  className="px-2 py-1 bg-rose-700 hover:bg-rose-600 text-white text-[11px] font-bold pixel-btn cursor-pointer"
                >
                  ปิด
                </button>
              </div>
              <CommanderProfileCard
                player={inspectPlayer}
                isSelf={inspectPlayer.uid === authSession.uid}
                isFriend={Boolean(overview.friendshipsByUid[inspectPlayer.uid])}
                hasPendingOutgoing={outgoingToUids.has(inspectPlayer.uid)}
                hasPendingIncoming={Boolean(incomingFromMap[inspectPlayer.uid])}
                actionBusy={actionBusy}
                onAddFriend={() => void handleSendFriendRequest(inspectPlayer)}
                onAcceptRequest={() => {
                  const req = incomingFromMap[inspectPlayer.uid];
                  if (req) void handleAcceptRequest(req.requestId);
                }}
                onRemoveFriend={() => void handleRemoveFriend(inspectPlayer)}
                onFriendlyDuel={() => {
                  setInspectPlayer(null);
                  onClose();
                  onLaunchFriendlyDuel(inspectPlayer);
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

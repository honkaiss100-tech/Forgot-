import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Building2,
  Check,
  Compass,
  Crown,
  Edit3,
  Globe,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { getArenaLeague } from '../data/modesData';
import { getProfileFrame } from '../data/profileData';
import { ArenaRankIcon } from './ArenaRankIcon';
import { AuthSession } from '../services/authService';
import {
  FriendOverviewData,
  acceptFriendRequest,
  fetchFriendsOverview,
  removeFriend,
  sendFriendRequest,
} from '../services/friendService';
import {
  OnlineLeaderboardCategory,
  OnlinePlayerSnapshot,
  buildOnlineLeaderboardRows,
  fetchOnlinePlayers,
  syncOnlinePlayerSnapshot,
} from '../services/onlineService';
import { PlayerSaveState } from '../types/game';
import { soundFx } from '../utils/soundFx';
import { CommanderProfileCard } from './CommanderProfileCard';
import { PixelSprite } from './PixelSprite';

interface OnlineLeaderboardModalProps {
  open: boolean;
  initialCategory?: OnlineLeaderboardCategory;
  save: PlayerSaveState;
  authSession: AuthSession;
  onClose: () => void;
  onRenamePlayer: (nextName: string) => void;
  onOpenAuthModal: () => void;
  onOpenFriendsProfile?: (tab?: 'FRIENDS' | 'ADD' | 'CUSTOMIZE') => void;
  onLaunchFriendlyDuel?: (opponent: OnlinePlayerSnapshot) => void;
}

const CATEGORY_TABS: Array<{
  id: OnlineLeaderboardCategory;
  label: string;
  unitLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'ARENA', label: 'Arena PvP', unitLabel: 'PTS', icon: Swords },
  { id: 'INFINITE', label: 'Infinite', unitLabel: 'FL', icon: Sparkles },
  { id: 'RAID', label: 'Raid Boss', unitLabel: 'DMG', icon: Skull },
  { id: 'TOWER', label: 'Tower 100F', unitLabel: 'FL', icon: Building2 },
  { id: 'DIMENSION', label: 'Dimension', unitLabel: 'PTS', icon: Compass },
  { id: 'POWER', label: 'Team Power', unitLabel: 'PWR', icon: Shield },
  { id: 'CHESS', label: 'Rider Chess', unitLabel: 'PTS', icon: Crown },
];

function extractReadableFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('permission')) {
        return `ไม่มีสิทธิ์เข้าถึงข้อมูลออนไลน์ (${parsed.operationType || 'read'} ${parsed.path || ''})`;
      }
      return parsed.error;
    }
  } catch {
    // plain text message
  }
  return raw || 'ไม่สามารถเชื่อมต่อฐานข้อมูลออนไลน์ได้';
}

export const OnlineLeaderboardModal: React.FC<OnlineLeaderboardModalProps> = ({
  open,
  initialCategory = 'ARENA',
  save,
  authSession,
  onClose,
  onRenamePlayer,
  onOpenAuthModal,
  onOpenFriendsProfile,
  onLaunchFriendlyDuel,
}) => {
  const [category, setCategory] = useState<OnlineLeaderboardCategory>(initialCategory);
  const [includeBots, setIncludeBots] = useState(true);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [realPlayers, setRealPlayers] = useState<OnlinePlayerSnapshot[]>([]);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(save.playerName || 'Commander');
  const [inspectPlayer, setInspectPlayer] = useState<OnlinePlayerSnapshot | null>(null);
  const [socialBusy, setSocialBusy] = useState(false);
  const [friendOverview, setFriendOverview] = useState<FriendOverviewData>({
    friends: [],
    friendshipsByUid: {},
    incomingRequests: [],
    outgoingRequests: [],
  });

  const isVerifiedOnline = authSession.mode === 'FIREBASE' && authSession.emailVerified;

  useEffect(() => {
    if (!open) return;
    setCategory(initialCategory);
    setInspectPlayer(null);
    setActionNotice(null);
    setDraftName(
      save.playerName && save.playerName !== 'Commander'
        ? save.playerName
        : authSession.displayName || 'Commander'
    );
    setEditingName(false);
  }, [open, initialCategory, save.playerName, authSession.displayName]);

  const loadLeaderboard = useCallback(
    async (
      targetCat: OnlineLeaderboardCategory,
      force = false,
      syncFirst = false,
      overrideSave?: PlayerSaveState
    ) => {
      setLoading(true);
      setErrorMsg(null);
      let syncWarning: string | null = null;
      if (syncFirst && authSession.mode === 'FIREBASE' && authSession.emailVerified) {
        try {
          await syncOnlinePlayerSnapshot(authSession, overrideSave || save, force);
        } catch (syncErr) {
          syncWarning = `อัปโหลดข้อมูลผู้เล่นไม่สำเร็จ: ${extractReadableFirestoreError(syncErr)}`;
        }
      }
      try {
        const res = await fetchOnlinePlayers(targetCat, force || syncFirst);
        setRealPlayers(res.players);
        setOffline(res.offline);
        if (authSession.mode === 'FIREBASE' && authSession.uid && authSession.emailVerified) {
          const ov = await fetchFriendsOverview(authSession.uid).catch(() => null);
          if (ov) setFriendOverview(ov);
        }
        if (syncWarning) {
          setErrorMsg(syncWarning);
        }
      } catch (err) {
        setOffline(false);
        setErrorMsg(syncWarning || extractReadableFirestoreError(err));
      } finally {
        setLoading(false);
      }
    },
    [authSession, save]
  );

  // When opening or switching accounts, sync current account snapshot first and force fresh server read
  useEffect(() => {
    if (!open) return;
    void loadLeaderboard(category, true, isVerifiedOnline);
    // Intentionally omit `save` and `loadLeaderboard` to avoid re-fetching on every save tick while modal is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, authSession.uid, authSession.emailVerified, category]);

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

  const rows = useMemo(
    () =>
      buildOnlineLeaderboardRows({
        category,
        realPlayers,
        save,
        myUid: authSession.uid,
        myDisplayName: authSession.displayName,
        includeBots,
      }),
    [category, realPlayers, save, authSession.uid, authSession.displayName, includeBots]
  );

  const serverPlayerCount = realPlayers.length;
  const selfOnServer = useMemo(
    () => Boolean(authSession.uid && realPlayers.some((p) => p.uid === authSession.uid)),
    [authSession.uid, realPlayers]
  );
  const outgoingUids = useMemo(
    () => new Set(friendOverview.outgoingRequests.map((r) => r.toUid)),
    [friendOverview.outgoingRequests]
  );
  const incomingMap = useMemo(
    () => Object.fromEntries(friendOverview.incomingRequests.map((r) => [r.fromUid, r])),
    [friendOverview.incomingRequests]
  );

  if (!open) return null;

  const activeMeta = CATEGORY_TABS.find((t) => t.id === category) || CATEGORY_TABS[0];

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 32);
    if (!cleaned) return;
    soundFx.buff();
    onRenamePlayer(cleaned);
    setEditingName(false);
    if (isVerifiedOnline) {
      void loadLeaderboard(category, true, true, { ...save, playerName: cleaned });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pl-safe pr-safe"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl max-h-[92dvh] flex flex-col bg-[#0B0E1A] pixel-frame-gold overflow-hidden text-[#F1EDE4]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#151833] border-b-2 border-[#090A0F] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-5 h-5 text-emerald-300 shrink-0" />
            <div className="min-w-0">
              <h2
                className="text-sm sm:text-base font-bold text-amber-300 truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                ONLINE RANKINGS · อันดับผู้บัญชาการออนไลน์
              </h2>
              <div className="text-[10px] font-mono text-slate-300">
                ผู้เล่นจริงในเซิร์ฟเวอร์: <strong className="text-emerald-300">{serverPlayerCount}</strong> คน
                {offline
                  ? ' · ออฟไลน์ (แสดงข้อมูลแคช/บอท)'
                  : errorMsg
                    ? ' · เกิดข้อผิดพลาดในการซิงค์'
                    : selfOnServer
                      ? ' · ซิงค์ฐานข้อมูลแล้ว (กดที่ชื่อเพื่อดูโปรไฟล์/เพิ่มเพื่อน)'
                      : isVerifiedOnline
                        ? ' · ซิงค์ฐานข้อมูลเรียลไทม์'
                        : ' · ดูอันดับ (ล็อกอินเพื่อบันทึกสถิติขึ้นเซิร์ฟเวอร์)'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {onOpenFriendsProfile && (
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  onClose();
                  onOpenFriendsProfile('CUSTOMIZE');
                }}
                className="min-h-[34px] px-2.5 bg-[#1B2A4A] hover:bg-[#243862] border border-amber-400/50 text-amber-200 text-xs font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">เพื่อน & โปรไฟล์</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                void loadLeaderboard(category, true, isVerifiedOnline);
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

        {/* Category Tabs */}
        <div className="px-3 py-2 bg-[#0E1324] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setCategory(tab.id);
                }}
                className={`min-h-[34px] px-3 py-1 text-xs font-mono font-bold border inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-[#090B14] border-amber-200'
                    : 'bg-[#141A30] hover:bg-[#1D2542] text-slate-300 border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Commander Name / Cloud Status / Bot Filter Strip */}
        <div className="px-3.5 py-2.5 bg-[#0A0D18] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {editingName ? (
              <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={32}
                  placeholder="ชื่อผู้บัญชาการ"
                  className="h-7 px-2 bg-[#13192E] border border-amber-400 text-xs text-white outline-none w-40"
                />
                <button
                  type="submit"
                  className="h-7 px-2 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" /> บันทึก
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="h-7 px-2 bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                >
                  ยกเลิก
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-mono">ชื่อของคุณ:</span>
                <strong className="text-amber-200 truncate max-w-[160px]">
                  {save.playerName && save.playerName !== 'Commander'
                    ? save.playerName
                    : authSession.displayName}
                </strong>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setEditingName(true);
                  }}
                  title="เปลี่ยนชื่อที่แสดงบนอันดับออนไลน์"
                  className="p-1 bg-[#171E36] hover:bg-[#232E52] border border-white/15 text-sky-300 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              </div>
            )}

            {!isVerifiedOnline && (
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  onClose();
                  onOpenAuthModal();
                }}
                className="px-2 py-0.5 bg-amber-950/70 hover:bg-amber-900 border border-amber-400/50 text-amber-200 text-[10.5px] font-mono cursor-pointer"
              >
                {authSession.mode === 'FIREBASE'
                  ? 'ยืนยันอีเมลเพื่อส่งสถิติขึ้นออนไลน์'
                  : 'ล็อกอิน Google เพื่อส่งสถิติขึ้นออนไลน์'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setIncludeBots((v) => !v);
            }}
            className={`px-2.5 py-1 border text-[11px] font-mono inline-flex items-center gap-1.5 cursor-pointer ${
              includeBots
                ? 'bg-sky-950/60 border-sky-400/50 text-sky-200'
                : 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{includeBots ? 'แสดงผู้เล่นจริง + [BOT]' : 'เฉพาะผู้เล่นจริงเท่านั้น'}</span>
          </button>
        </div>

        {/* Diagnostic / Notice Banners */}
        {actionNotice && (
          <div className="px-3.5 py-2 bg-emerald-950/75 border-b border-emerald-400/50 text-emerald-200 text-[11px] font-mono shrink-0">
            {actionNotice}
          </div>
        )}

        {errorMsg && (
          <div className="px-3.5 py-2 bg-rose-950/70 border-b border-rose-500/40 text-rose-200 text-[11px] font-mono flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
            <span className="min-w-0 break-words">{errorMsg}</span>
          </div>
        )}

        {/* Leaderboard List */}
        <div className="p-3 sm:p-4 space-y-1.5 overflow-y-auto flex-1 min-h-0">
          {rows.map((row, idx) => {
            const rank = idx + 1;
            const leagueInfo = category === 'ARENA' ? getArenaLeague(row.score) : null;
            const teamChars = (row.teamIds || [])
              .map((id) => CHARACTER_MAP[id]?.name)
              .filter(Boolean)
              .slice(0, 3);
            const avatarChar =
              (row.profileAvatarId && CHARACTER_MAP[row.profileAvatarId]) ||
              (row.teamIds?.[0] && CHARACTER_MAP[row.teamIds[0]]) ||
              CHARACTERS[0];
            const frame = getProfileFrame(row.profileFrameId || row.equippedCosmeticId);
            const isFriend = Boolean(!row.isSelf && !row.isBot && friendOverview.friendshipsByUid[row.id]);
            const canInspect = Boolean(!row.isBot && row.snapshot);

            return (
              <div
                key={row.id}
                onClick={
                  canInspect
                    ? () => {
                        soundFx.tap();
                        setInspectPlayer(row.snapshot!);
                      }
                    : undefined
                }
                className={`px-3 py-2 border flex items-center justify-between gap-2 text-xs font-mono ${
                  row.isSelf
                    ? 'bg-amber-950/55 border-amber-400 text-amber-100'
                    : row.isBot
                      ? 'bg-[#0F1322] border-white/10 text-slate-300'
                      : 'bg-[#111933] border-emerald-500/35 text-slate-100 hover:border-cyan-400/70'
                } ${canInspect ? 'cursor-pointer' : ''}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 text-center font-bold shrink-0 ${
                      rank === 1
                        ? 'text-yellow-300'
                        : rank === 2
                          ? 'text-slate-200'
                          : rank === 3
                            ? 'text-amber-500'
                            : 'text-slate-400'
                    }`}
                  >
                    {rank <= 3 ? <Trophy className="w-4 h-4 inline" /> : `#${rank}`}
                  </span>

                  {!row.isBot && (
                    <div
                      className={`w-9 h-9 bg-[#090C18] border ${frame.borderClass} flex items-center justify-center shrink-0`}
                    >
                      <PixelSprite character={avatarChar} mode="BATTLE" anim="IDLE" size={32} />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.2 text-[9px] font-bold border shrink-0 inline-flex items-center gap-0.5 ${
                          row.isBot
                            ? 'bg-slate-800 border-slate-600 text-slate-300'
                            : 'bg-emerald-950/80 border-emerald-400/60 text-emerald-300'
                        }`}
                      >
                        {row.isBot ? <Bot className="w-2.5 h-2.5" /> : <UserCheck className="w-2.5 h-2.5" />}
                        <span>{row.isBot ? 'BOT' : 'ONLINE'}</span>
                      </span>
                      {isFriend && (
                        <span className="px-1.5 py-0.2 text-[9px] font-bold border bg-cyan-950/80 border-cyan-400/60 text-cyan-200">
                          FRIEND
                        </span>
                      )}
                      <span className="font-bold text-white truncate">{row.displayName}</span>
                      {row.profileTitle && !row.isBot && (
                        <span className="hidden sm:inline text-[9.5px] text-amber-200/80">
                          [{row.profileTitle}]
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {row.subLabel}
                      {teamChars.length > 0 ? ` · [${teamChars.join(', ')}]` : ''}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-bold text-amber-300 tabular-nums">
                    {row.score.toLocaleString()} {activeMeta.unitLabel}
                  </div>
                  {leagueInfo && (
                    <div className="text-[9.5px] text-sky-300 inline-flex items-center justify-end gap-1 mt-0.5">
                      <ArenaRankIcon league={leagueInfo.league} size={18} />
                      <span>{leagueInfo.league}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {rows.length === 0 && (
            <div className="text-center py-8 text-xs font-mono text-slate-400">
              ยังไม่มีข้อมูลผู้เล่นออนไลน์ในหมวดนี้ — ลองเปิดรวม [BOT] หรือเป็นคนแรกที่ขึ้นอันดับ!
            </div>
          )}
        </div>

        {/* Inspect Player Card Sub-Modal */}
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
                  <Users className="w-4 h-4" /> โปรไฟล์ผู้บัญชาการออนไลน์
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
                isFriend={Boolean(friendOverview.friendshipsByUid[inspectPlayer.uid])}
                hasPendingOutgoing={outgoingUids.has(inspectPlayer.uid)}
                hasPendingIncoming={Boolean(incomingMap[inspectPlayer.uid])}
                actionBusy={socialBusy}
                onAddFriend={async () => {
                  if (!isVerifiedOnline) {
                    setInspectPlayer(null);
                    onClose();
                    onOpenAuthModal();
                    return;
                  }
                  setSocialBusy(true);
                  try {
                    const res = await sendFriendRequest(authSession, save, inspectPlayer);
                    setActionNotice(
                      res === 'AUTO_ACCEPTED'
                        ? `คุณและ ${inspectPlayer.displayName} เป็นเพื่อนกันเรียบร้อยแล้ว!`
                        : `ส่งคำขอเป็นเพื่อนถึง ${inspectPlayer.displayName} แล้ว`
                    );
                    const ov = await fetchFriendsOverview(authSession.uid!);
                    setFriendOverview(ov);
                  } catch (err) {
                    setErrorMsg(extractReadableFirestoreError(err));
                  } finally {
                    setSocialBusy(false);
                  }
                }}
                onAcceptRequest={async () => {
                  const req = incomingMap[inspectPlayer.uid];
                  if (!req) return;
                  setSocialBusy(true);
                  try {
                    await acceptFriendRequest(authSession, req);
                    setActionNotice(`รับ ${inspectPlayer.displayName} เป็นเพื่อนเรียบร้อยแล้ว!`);
                    const ov = await fetchFriendsOverview(authSession.uid!);
                    setFriendOverview(ov);
                  } catch (err) {
                    setErrorMsg(extractReadableFirestoreError(err));
                  } finally {
                    setSocialBusy(false);
                  }
                }}
                onRemoveFriend={async () => {
                  if (!authSession.uid) return;
                  setSocialBusy(true);
                  try {
                    await removeFriend(authSession.uid, inspectPlayer.uid);
                    setActionNotice(`ลบ ${inspectPlayer.displayName} ออกจากรายชื่อเพื่อนแล้ว`);
                    const ov = await fetchFriendsOverview(authSession.uid);
                    setFriendOverview(ov);
                  } catch (err) {
                    setErrorMsg(extractReadableFirestoreError(err));
                  } finally {
                    setSocialBusy(false);
                  }
                }}
                onFriendlyDuel={
                  onLaunchFriendlyDuel
                    ? () => {
                        setInspectPlayer(null);
                        onClose();
                        onLaunchFriendlyDuel(inspectPlayer);
                      }
                    : undefined
                }
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { getArenaLeague } from '../data/modesData';
import { getProfileBanner, getProfileFrame, getProfileTitleDef } from '../data/profileData';
import { OnlinePlayerSnapshot } from '../services/onlineService';
import { soundFx } from '../utils/soundFx';
import { ArenaRankIcon } from './ArenaRankIcon';
import { PixelSprite } from './PixelSprite';

interface CommanderProfileCardProps {
  player: OnlinePlayerSnapshot;
  isSelf?: boolean;
  isFriend?: boolean;
  hasPendingOutgoing?: boolean;
  hasPendingIncoming?: boolean;
  compact?: boolean;
  onAddFriend?: () => void;
  onAcceptRequest?: () => void;
  onRemoveFriend?: () => void;
  onFriendlyDuel?: () => void;
  actionBusy?: boolean;
}

export const CommanderProfileCard: React.FC<CommanderProfileCardProps> = ({
  player,
  isSelf = false,
  isFriend = false,
  hasPendingOutgoing = false,
  hasPendingIncoming = false,
  compact = false,
  onAddFriend,
  onAcceptRequest,
  onRemoveFriend,
  onFriendlyDuel,
  actionBusy = false,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const banner = getProfileBanner(player.profileBannerId);
  const frame = getProfileFrame(player.profileFrameId || player.equippedCosmeticId);
  const titleDef = getProfileTitleDef(player.profileTitle);
  const avatarChar =
    CHARACTER_MAP[player.profileAvatarId] ||
    CHARACTER_MAP[player.defenseTeamIds[0]] ||
    CHARACTERS[0];
  const league = getArenaLeague(player.arenaRating);
  const showcaseIds = (
    player.showcaseCharIds?.length ? player.showcaseCharIds : player.defenseTeamIds
  )
    .filter((id) => Boolean(CHARACTER_MAP[id]))
    .slice(0, 3);

  const handleCopyFriendCode = async () => {
    if (!player.friendCode || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(player.friendCode);
      soundFx.tap();
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  return (
    <div
      className={`relative overflow-hidden border-2 bg-[#0B0E1A] ${frame.borderClass} ${frame.glowClass}`}
    >
      {/* Banner Backdrop */}
      <div className={`relative ${compact ? 'p-3' : 'p-3.5 sm:p-4'} overflow-hidden`}>
        {banner.imageUrl ? (
          <img
            src={banner.imageUrl}
            alt={banner.name}
            className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
          />
        ) : (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${banner.gradientClass} opacity-95 pointer-events-none`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070913]/92 via-[#090C19]/80 to-[#070913]/92 pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Avatar + Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-[#0A0E1C]/95 border-2 ${frame.borderClass} flex items-center justify-center overflow-hidden`}
            >
              <PixelSprite
                character={avatarChar}
                mode="BATTLE"
                anim="IDLE"
                size={compact ? 58 : 68}
              />
              <span
                className={`absolute bottom-0 left-0 right-0 text-center text-[8px] font-mono font-bold px-1 border-t ${frame.badgeBgClass}`}
              >
                {frame.badge}
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`px-1.5 py-0.5 text-[9px] font-mono font-bold border ${titleDef.colorClass}`}
                >
                  {player.profileTitle || titleDef.label}
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-[#141A30] border border-amber-400/50 text-amber-300">
                  LV {player.commanderLevel}
                </span>
                {isSelf && (
                  <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-amber-500 text-[#090B14]">
                    คุณ
                  </span>
                )}
                {isFriend && !isSelf && (
                  <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-emerald-950/90 border border-emerald-400 text-emerald-300 inline-flex items-center gap-0.5">
                    <UserCheck className="w-2.5 h-2.5" /> เพื่อน
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className="text-sm sm:text-base font-bold text-white truncate"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {player.displayName}
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopyFriendCode()}
                  title="คัดลอก Friend Code"
                  className="px-1.5 py-0.5 bg-[#12182D]/90 hover:bg-[#1E2747] border border-cyan-400/40 text-cyan-200 text-[9.5px] font-mono inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{player.friendCode}</span>
                  {copiedCode ? (
                    <Check className="w-2.5 h-2.5 text-emerald-300" />
                  ) : (
                    <Copy className="w-2.5 h-2.5" />
                  )}
                </button>
              </div>

              <p className="text-[11px] font-mono text-slate-200/90 line-clamp-2">
                “{player.profileBio || 'พร้อมร่วมศึกข้ามมิติกับเหล่าไรเดอร์!'}”
              </p>
            </div>
          </div>

          {/* Showcase Riders */}
          {showcaseIds.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
              {showcaseIds.map((id, idx) => {
                const ch = CHARACTER_MAP[id];
                if (!ch) return null;
                return (
                  <div
                    key={`${id}-${idx}`}
                    title={ch.name}
                    className="w-11 h-12 bg-[#0D1326]/90 border border-white/15 flex flex-col items-center justify-center p-0.5"
                  >
                    <PixelSprite character={ch} mode="BATTLE" anim="IDLE" size={34} />
                    <span className="text-[7.5px] font-mono text-slate-300 truncate max-w-full">
                      {ch.name.replace('Kamen Rider ', '')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="relative z-10 mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] font-mono">
          <div className="bg-[#0B0F1F]/90 border border-white/10 px-2 py-1.5 flex items-center justify-between">
            <span className="text-slate-400 inline-flex items-center gap-1">
              <Shield className="w-3 h-3 text-sky-300" /> Team PWR
            </span>
            <strong className="text-amber-300 tabular-nums">
              {player.teamPower.toLocaleString()}
            </strong>
          </div>
          <div className="bg-[#0B0F1F]/90 border border-white/10 px-2 py-1.5 flex items-center justify-between">
            <span className="text-slate-400 inline-flex items-center gap-1">
              <ArenaRankIcon league={league.league} size={18} /> {league.league}
            </span>
            <strong className="text-sky-300 tabular-nums">{player.arenaRating}</strong>
          </div>
          <div className="bg-[#0B0F1F]/90 border border-white/10 px-2 py-1.5 flex items-center justify-between">
            <span className="text-slate-400 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-orange-300" /> Infinite
            </span>
            <strong className="text-emerald-300 tabular-nums">FL {player.infiniteBestFloor}</strong>
          </div>
          <div className="bg-[#0B0F1F]/90 border border-white/10 px-2 py-1.5 flex items-center justify-between">
            <span className="text-slate-400">Tower</span>
            <strong className="text-violet-300 tabular-nums">FL {player.towerBestFloor}/100</strong>
          </div>
        </div>

        {/* Action Strip */}
        {!isSelf && (onAddFriend || onAcceptRequest || onRemoveFriend || onFriendlyDuel) && (
          <div className="relative z-10 mt-2.5 flex flex-wrap items-center gap-2">
            {onFriendlyDuel && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => {
                  soundFx.tap();
                  onFriendlyDuel();
                }}
                className="min-h-[32px] px-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-[#090B14] text-[11px] font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>ประลองกระชับมิตร 3v3</span>
              </button>
            )}

            {isFriend ? (
              onRemoveFriend && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    soundFx.tap();
                    onRemoveFriend();
                  }}
                  className="min-h-[32px] px-2.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <UserMinus className="w-3.5 h-3.5" />
                  <span>ลบเพื่อน</span>
                </button>
              )
            ) : hasPendingIncoming && onAcceptRequest ? (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => {
                  soundFx.buff();
                  onAcceptRequest();
                }}
                className="min-h-[32px] px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>ตอบรับคำขอเป็นเพื่อน</span>
              </button>
            ) : hasPendingOutgoing ? (
              <span className="min-h-[32px] px-2.5 bg-slate-800/80 border border-slate-600 text-slate-300 text-[11px] font-mono inline-flex items-center gap-1">
                ส่งคำขอไปแล้ว (รอตอบรับ)
              </span>
            ) : (
              onAddFriend && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    soundFx.tap();
                    onAddFriend();
                  }}
                  className="min-h-[32px] px-3 bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>ส่งคำขอเป็นเพื่อน</span>
                </button>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
};

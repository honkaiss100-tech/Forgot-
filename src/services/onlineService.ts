import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { ARENA_COSMETICS, ArenaOpponent, getArenaLeague } from '../data/modesData';
import {
  getProfileBanner,
  getProfileFrame,
  getProfileTitleDef,
  isProfileFrameUnlocked,
} from '../data/profileData';
import { OperationType, db, handleFirestoreError, isFirestoreOfflineError } from '../firebase';
import { PlayerSaveState, RiderFormMode } from '../types/game';
import { computeHeroStats, computeTeamPower, getCommanderProgress } from '../utils/gameLogic';
import { AuthSession } from './authService';

export interface DefenseUnitSnapshot {
  charId: string;
  formMode: RiderFormMode;
  level: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  power: number;
}

export interface OnlinePlayerSnapshot {
  uid: string;
  displayName: string;
  commanderLevel: number;
  teamPower: number;
  defensePower: number;
  infiniteBestFloor: number;
  arenaRating: number;
  arenaWins: number;
  arenaLosses: number;
  equippedCosmeticId: string;
  defenseTeamIds: string[];
  defenseUnits: DefenseUnitSnapshot[];
  dimensionWeeklyScore: number;
  raidBestScore: number;
  raidTotalDamage: number;
  towerBestFloor: number;
  chessPoints: number;
  chessWins: number;
  friendCode: string;
  profileBio: string;
  profileAvatarId: string;
  profileBannerId: string;
  profileFrameId: string;
  profileTitle: string;
  showcaseCharIds: string[];
  updatedAtMs?: number;
}

export interface WorldRaidState {
  eventId: string;
  bossName: string;
  maxHp: number;
  totalDamage: number;
  totalHits: number;
  lastContributorName: string;
  updatedAtMs?: number;
  isLive: boolean;
}

export type OnlineLeaderboardCategory =
  | 'ARENA'
  | 'INFINITE'
  | 'RAID'
  | 'DIMENSION'
  | 'TOWER'
  | 'POWER'
  | 'CHESS';

export interface OnlineLeaderboardRow {
  id: string;
  displayName: string;
  score: number;
  commanderLevel: number;
  equippedCosmeticId: string;
  isBot: boolean;
  isSelf: boolean;
  subLabel: string;
  teamIds?: string[];
  profileAvatarId?: string;
  profileFrameId?: string;
  profileTitle?: string;
  snapshot?: OnlinePlayerSnapshot;
}

const ORDER_FIELD_BY_CATEGORY: Record<OnlineLeaderboardCategory, keyof OnlinePlayerSnapshot> = {
  ARENA: 'arenaRating',
  INFINITE: 'infiniteBestFloor',
  RAID: 'raidBestScore',
  DIMENSION: 'dimensionWeeklyScore',
  TOWER: 'towerBestFloor',
  POWER: 'teamPower',
  CHESS: 'chessPoints',
};

const GLOBAL_WORLD_BOSS_MAX_HP = 1_000_000;
const CACHE_TTL_MS = 30_000;

const cachedLists: Partial<Record<OnlineLeaderboardCategory, { ts: number; rows: OnlinePlayerSnapshot[] }>> = {};
let cachedWorldRaid: { ts: number; data: WorldRaidState } | null = null;
const lastSyncedDigestByUid: Record<string, string> = {};

function sanitizeUid(uid: string): string {
  return uid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export function formatFriendCode(uid: string | null | undefined): string {
  if (!uid) return 'PR-LOCAL';
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `PR-${clean.slice(0, 8).padEnd(4, '0')}`;
}

function truncateUtf8(input: string, maxBytes: number): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (typeof TextEncoder === 'undefined') {
    return trimmed.slice(0, Math.floor(maxBytes / 3));
  }
  const encoder = new TextEncoder();
  let out = '';
  let byteCount = 0;
  for (const ch of trimmed) {
    const chBytes = encoder.encode(ch).length;
    if (byteCount + chBytes > maxBytes) break;
    out += ch;
    byteCount += chBytes;
  }
  return out;
}

export function clearOnlineCaches(): void {
  (Object.keys(cachedLists) as OnlineLeaderboardCategory[]).forEach((k) => {
    delete cachedLists[k];
  });
  cachedWorldRaid = null;
}

function isMissingIndexError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code || '';
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    code === 'failed-precondition' ||
    msg.includes('failed-precondition') ||
    msg.includes('requires an index') ||
    msg.includes('no matching index')
  );
}

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function buildDefenseSnapshot(save: PlayerSaveState): {
  defenseTeamIds: string[];
  defenseUnits: DefenseUnitSnapshot[];
  defensePower: number;
} {
  const chosenIds = save.arena.defenseTeamIds.some((id) => Boolean(id && save.heroes[id]?.unlocked))
    ? save.arena.defenseTeamIds
    : save.teamIds;

  const defenseTeamIds: string[] = [];
  const defenseUnits: DefenseUnitSnapshot[] = [];
  let defensePower = 0;

  for (const id of chosenIds) {
    if (!id) continue;
    const ch = CHARACTER_MAP[id];
    const prog = save.heroes[id];
    if (!ch || !prog || !prog.unlocked) continue;
    const st = computeHeroStats(ch, prog, save.inventory, save.base?.research);
    const formMode: RiderFormMode = prog.formUnlocked && prog.activeForm === 'FINAL' ? 'FINAL' : 'BASE';
    defenseTeamIds.push(id.slice(0, 32));
    defenseUnits.push({
      charId: id.slice(0, 32),
      formMode,
      level: clampInt(prog.level, 1, 100),
      hp: clampInt(st.hp, 100, 10_000_000),
      atk: clampInt(st.atk, 20, 1_000_000),
      def: clampInt(st.def, 10, 1_000_000),
      spd: clampInt(st.spd, 40, 2_000),
      power: clampInt(st.power, 0, 50_000_000),
    });
    defensePower += st.power;
    if (defenseTeamIds.length >= 3) break;
  }

  return {
    defenseTeamIds,
    defenseUnits,
    defensePower: clampInt(defensePower, 0, 100_000_000),
  };
}

export function buildLocalOnlineSnapshot(
  session: AuthSession,
  save: PlayerSaveState
): Omit<OnlinePlayerSnapshot, 'updatedAtMs'> {
  const uid = sanitizeUid(session.uid || 'local-player');
  const rawName =
    save.playerName && save.playerName !== 'Commander'
      ? save.playerName
      : session.displayName || save.playerName || 'Commander';
  const displayName = truncateUtf8(rawName, 64) || 'Commander';

  const commanderLevel = clampInt(getCommanderProgress(save).level, 1, 100);
  const teamPower = clampInt(computeTeamPower(save, save.teamIds), 0, 100_000_000);
  const { defenseTeamIds, defenseUnits, defensePower } = buildDefenseSnapshot(save);
  const raidBestScore = clampInt(
    Math.max(save.raid.dailyBestScore, save.raid.weeklyBestScore, save.raid.seasonBestScore),
    0,
    100_000_000
  );
  const cosmeticValid = ARENA_COSMETICS.some((c) => c.id === save.arena.equippedCosmeticId)
    ? save.arena.equippedCosmeticId
    : 'frame-default';

  const rawProfileFrame = getProfileFrame(save.profile?.frameId || cosmeticValid);
  const profileFrameId = isProfileFrameUnlocked(rawProfileFrame, save)
    ? rawProfileFrame.id
    : cosmeticValid;
  const profileBannerId = getProfileBanner(save.profile?.bannerId).id;
  const profileAvatarId =
    save.profile?.avatarCharId && CHARACTER_MAP[save.profile.avatarCharId]
      ? save.profile.avatarCharId
      : defenseTeamIds[0] || 'PR-001';
  const rawTitleDef = getProfileTitleDef(save.profile?.titleId);
  const profileTitle = truncateUtf8(
    rawTitleDef.isUnlocked(save) ? rawTitleDef.label : 'Pixel Rider Commander',
    64
  ) || 'Pixel Rider Commander';
  const profileBio = truncateUtf8(
    save.profile?.bio || 'พร้อมร่วมศึกข้ามมิติกับเหล่าไรเดอร์!',
    150
  );
  const showcaseCharIds = (save.profile?.showcaseCharIds?.length
    ? save.profile.showcaseCharIds
    : defenseTeamIds
  )
    .filter((id) => Boolean(id && CHARACTER_MAP[id]))
    .slice(0, 3)
    .map((id) => id.slice(0, 32));
  const friendCode = truncateUtf8(formatFriendCode(uid), 24) || 'PR-0000';

  return {
    uid,
    displayName,
    commanderLevel,
    teamPower,
    defensePower,
    infiniteBestFloor: clampInt(save.infiniteBestFloor || 0, 0, 100_000),
    arenaRating: clampInt(save.arena.rating || 1000, 0, 100_000),
    arenaWins: clampInt(save.arena.wins || 0, 0, 1_000_000),
    arenaLosses: clampInt(save.arena.losses || 0, 0, 1_000_000),
    equippedCosmeticId: cosmeticValid.slice(0, 64),
    defenseTeamIds,
    defenseUnits,
    dimensionWeeklyScore: clampInt(save.dimension.weeklyScore || 0, 0, 100_000_000),
    raidBestScore: clampInt(raidBestScore, 0, 100_000_000),
    raidTotalDamage: clampInt(save.raid.totalDamageDealt || 0, 0, 1_000_000_000),
    towerBestFloor: clampInt(Math.max(save.tower.highestFloor || 0, save.tower.seasonBestFloor || 0), 0, 100),
    chessPoints: clampInt(save.riderChess?.chessPoints || 0, 0, 100_000_000),
    chessWins: clampInt(save.riderChess?.wins || 0, 0, 1_000_000),
    friendCode,
    profileBio,
    profileAvatarId: profileAvatarId.slice(0, 32),
    profileBannerId: profileBannerId.slice(0, 32),
    profileFrameId: profileFrameId.slice(0, 64),
    profileTitle,
    showcaseCharIds,
  };
}

export async function syncOnlinePlayerSnapshot(
  session: AuthSession,
  save: PlayerSaveState,
  force = false
): Promise<'SYNCED' | 'SKIPPED_UNCHANGED' | 'SKIPPED_AUTH'> {
  if (session.mode !== 'FIREBASE' || !session.uid || !session.emailVerified) {
    return 'SKIPPED_AUTH';
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'SKIPPED_AUTH';
  }

  const payload = buildLocalOnlineSnapshot(session, save);
  const digest = JSON.stringify(payload);
  if (!force && lastSyncedDigestByUid[payload.uid] === digest) {
    return 'SKIPPED_UNCHANGED';
  }

  const docRef = doc(db, 'online_players', payload.uid);
  const path = `online_players/${payload.uid}`;
  try {
    const existing = await getDoc(docRef);
    if (!existing.exists()) {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { uid: _omitUid, ...mutableFields } = payload;
      void _omitUid;
      await updateDoc(docRef, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    }
    lastSyncedDigestByUid[payload.uid] = digest;
    (Object.keys(cachedLists) as OnlineLeaderboardCategory[]).forEach((k) => {
      delete cachedLists[k];
    });
    return 'SYNCED';
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return 'SKIPPED_AUTH';
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function parseSnapshotDoc(raw: Record<string, unknown>, id: string): OnlinePlayerSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && raw.uid ? raw.uid : id;
  const displayName = typeof raw.displayName === 'string' && raw.displayName ? raw.displayName : 'Commander';
  const updatedAtRaw = raw.updatedAt as Timestamp | undefined;
  const updatedAtMs =
    updatedAtRaw && typeof updatedAtRaw.toMillis === 'function' ? updatedAtRaw.toMillis() : undefined;

  const defenseTeamIds = Array.isArray(raw.defenseTeamIds)
    ? raw.defenseTeamIds.filter((x): x is string => typeof x === 'string').slice(0, 3)
    : [];

  const defenseUnits: DefenseUnitSnapshot[] = Array.isArray(raw.defenseUnits)
    ? raw.defenseUnits
        .filter((u): u is Record<string, unknown> => Boolean(u && typeof u === 'object'))
        .slice(0, 3)
        .map((u) => ({
          charId: typeof u.charId === 'string' ? u.charId : 'PR-001',
          formMode: u.formMode === 'FINAL' ? 'FINAL' : 'BASE',
          level: typeof u.level === 'number' ? u.level : 10,
          hp: typeof u.hp === 'number' ? u.hp : 1200,
          atk: typeof u.atk === 'number' ? u.atk : 150,
          def: typeof u.def === 'number' ? u.def : 60,
          spd: typeof u.spd === 'number' ? u.spd : 105,
          power: typeof u.power === 'number' ? u.power : 1200,
        }))
    : [];

  const showcaseCharIds = Array.isArray(raw.showcaseCharIds)
    ? raw.showcaseCharIds.filter((x): x is string => typeof x === 'string' && Boolean(CHARACTER_MAP[x])).slice(0, 3)
    : defenseTeamIds;

  return {
    uid,
    displayName,
    commanderLevel: typeof raw.commanderLevel === 'number' ? raw.commanderLevel : 1,
    teamPower: typeof raw.teamPower === 'number' ? raw.teamPower : 0,
    defensePower: typeof raw.defensePower === 'number' ? raw.defensePower : 0,
    infiniteBestFloor: typeof raw.infiniteBestFloor === 'number' ? raw.infiniteBestFloor : 0,
    arenaRating: typeof raw.arenaRating === 'number' ? raw.arenaRating : 1000,
    arenaWins: typeof raw.arenaWins === 'number' ? raw.arenaWins : 0,
    arenaLosses: typeof raw.arenaLosses === 'number' ? raw.arenaLosses : 0,
    equippedCosmeticId:
      typeof raw.equippedCosmeticId === 'string' ? raw.equippedCosmeticId : 'frame-default',
    defenseTeamIds,
    defenseUnits,
    dimensionWeeklyScore: typeof raw.dimensionWeeklyScore === 'number' ? raw.dimensionWeeklyScore : 0,
    raidBestScore: typeof raw.raidBestScore === 'number' ? raw.raidBestScore : 0,
    raidTotalDamage: typeof raw.raidTotalDamage === 'number' ? raw.raidTotalDamage : 0,
    towerBestFloor: typeof raw.towerBestFloor === 'number' ? raw.towerBestFloor : 0,
    chessPoints: typeof raw.chessPoints === 'number' ? raw.chessPoints : 0,
    chessWins: typeof raw.chessWins === 'number' ? raw.chessWins : 0,
    friendCode: typeof raw.friendCode === 'string' && raw.friendCode ? raw.friendCode : formatFriendCode(uid),
    profileBio: typeof raw.profileBio === 'string' ? raw.profileBio : 'พร้อมร่วมศึกข้ามมิติกับเหล่าไรเดอร์!',
    profileAvatarId:
      typeof raw.profileAvatarId === 'string' && CHARACTER_MAP[raw.profileAvatarId]
        ? raw.profileAvatarId
        : defenseTeamIds[0] || 'PR-001',
    profileBannerId:
      typeof raw.profileBannerId === 'string' && raw.profileBannerId ? raw.profileBannerId : 'banner-cyber-grid',
    profileFrameId:
      typeof raw.profileFrameId === 'string' && raw.profileFrameId
        ? raw.profileFrameId
        : typeof raw.equippedCosmeticId === 'string'
          ? raw.equippedCosmeticId
          : 'frame-default',
    profileTitle:
      typeof raw.profileTitle === 'string' && raw.profileTitle ? raw.profileTitle : 'Pixel Rider Commander',
    showcaseCharIds,
    updatedAtMs,
  };
}

export async function fetchOnlinePlayerByUid(uid: string): Promise<OnlinePlayerSnapshot | null> {
  const safeUid = sanitizeUid(uid);
  const path = `online_players/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'online_players', safeUid));
    if (!snap.exists()) return null;
    return parseSnapshotDoc(snap.data() as Record<string, unknown>, snap.id);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchOnlinePlayers(
  category: OnlineLeaderboardCategory,
  forceRefresh = false
): Promise<{ players: OnlinePlayerSnapshot[]; fromCache: boolean; offline: boolean }> {
  const cached = cachedLists[category];
  if (!forceRefresh && cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { players: cached.rows, fromCache: true, offline: false };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { players: cached?.rows || [], fromCache: true, offline: true };
  }

  const field = ORDER_FIELD_BY_CATEGORY[category];
  const path = 'online_players';
  try {
    let rows: OnlinePlayerSnapshot[];
    try {
      const q = query(collection(db, path), orderBy(field, 'desc'), limit(25));
      const snap = await getDocs(q);
      rows = snap.docs
        .map((d) => parseSnapshotDoc(d.data() as Record<string, unknown>, d.id))
        .filter((x): x is OnlinePlayerSnapshot => Boolean(x));
    } catch (orderedError) {
      if (!isMissingIndexError(orderedError)) {
        throw orderedError;
      }
      // Firestore Enterprise Edition fallback if single-field descending index is not created yet
      const fallbackQuery = query(collection(db, path), limit(30));
      const snap = await getDocs(fallbackQuery);
      rows = snap.docs
        .map((d) => parseSnapshotDoc(d.data() as Record<string, unknown>, d.id))
        .filter((x): x is OnlinePlayerSnapshot => Boolean(x))
        .sort((a, b) => Number(b[field] ?? 0) - Number(a[field] ?? 0))
        .slice(0, 25);
    }
    cachedLists[category] = { ts: Date.now(), rows };
    return { players: rows, fromCache: false, offline: false };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return { players: cached?.rows || [], fromCache: true, offline: true };
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWorldRaidState(forceRefresh = false): Promise<WorldRaidState> {
  if (!forceRefresh && cachedWorldRaid && Date.now() - cachedWorldRaid.ts < CACHE_TTL_MS) {
    return cachedWorldRaid.data;
  }
  const fallback: WorldRaidState = cachedWorldRaid?.data || {
    eventId: 'coop_evolto',
    bossName: 'World Rift: Ultimate Evolto',
    maxHp: GLOBAL_WORLD_BOSS_MAX_HP,
    totalDamage: 0,
    totalHits: 0,
    lastContributorName: 'ยังไม่มีการโจมตี',
    isLive: false,
  };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return fallback;
  }

  const path = 'world_events/coop_evolto';
  try {
    const snap = await getDoc(doc(db, 'world_events', 'coop_evolto'));
    if (!snap.exists()) {
      return { ...fallback, isLive: true };
    }
    const raw = snap.data() as Record<string, unknown>;
    const updatedAtRaw = raw.updatedAt as Timestamp | undefined;
    const data: WorldRaidState = {
      eventId: 'coop_evolto',
      bossName: typeof raw.bossName === 'string' ? raw.bossName : 'World Rift: Ultimate Evolto',
      maxHp: typeof raw.maxHp === 'number' ? raw.maxHp : GLOBAL_WORLD_BOSS_MAX_HP,
      totalDamage: typeof raw.totalDamage === 'number' ? raw.totalDamage : 0,
      totalHits: typeof raw.totalHits === 'number' ? raw.totalHits : 0,
      lastContributorName:
        typeof raw.lastContributorName === 'string' ? raw.lastContributorName : 'Commander',
      updatedAtMs:
        updatedAtRaw && typeof updatedAtRaw.toMillis === 'function' ? updatedAtRaw.toMillis() : undefined,
      isLive: true,
    };
    cachedWorldRaid = { ts: Date.now(), data };
    return data;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return fallback;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function contributeWorldRaidDamage(
  session: AuthSession,
  playerName: string,
  damageDealt: number
): Promise<WorldRaidState | null> {
  if (session.mode !== 'FIREBASE' || !session.uid || !session.emailVerified) {
    return null;
  }
  const safeDamage = clampInt(damageDealt, 1, 500_000);
  const safeUid = sanitizeUid(session.uid);
  const cleanName = truncateUtf8(playerName || session.displayName || 'Commander', 64) || 'Commander';
  const docRef = doc(db, 'world_events', 'coop_evolto');
  const path = 'world_events/coop_evolto';

  try {
    const updated = await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        tx.set(docRef, {
          eventId: 'coop_evolto',
          bossName: 'World Rift: Ultimate Evolto',
          maxHp: GLOBAL_WORLD_BOSS_MAX_HP,
          totalDamage: safeDamage,
          totalHits: 1,
          lastContributorUid: safeUid,
          lastContributorName: cleanName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          eventId: 'coop_evolto',
          bossName: 'World Rift: Ultimate Evolto',
          maxHp: GLOBAL_WORLD_BOSS_MAX_HP,
          totalDamage: safeDamage,
          totalHits: 1,
          lastContributorName: cleanName,
          isLive: true,
        } satisfies WorldRaidState;
      }
      const prev = snap.data() as Record<string, unknown>;
      const prevDmg = typeof prev.totalDamage === 'number' ? prev.totalDamage : 0;
      const prevHits = typeof prev.totalHits === 'number' ? prev.totalHits : 0;
      const nextDmg = prevDmg + safeDamage;
      const nextHits = prevHits + 1;
      tx.update(docRef, {
        totalDamage: nextDmg,
        totalHits: nextHits,
        lastContributorUid: safeUid,
        lastContributorName: cleanName,
        updatedAt: serverTimestamp(),
      });
      return {
        eventId: 'coop_evolto',
        bossName: typeof prev.bossName === 'string' ? prev.bossName : 'World Rift: Ultimate Evolto',
        maxHp: typeof prev.maxHp === 'number' ? prev.maxHp : GLOBAL_WORLD_BOSS_MAX_HP,
        totalDamage: nextDmg,
        totalHits: nextHits,
        lastContributorName: cleanName,
        isLive: true,
      } satisfies WorldRaidState;
    });
    cachedWorldRaid = { ts: Date.now(), data: updated };
    return updated;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return null;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

interface BotProfileTemplate {
  id: string;
  name: string;
  charIds: string[];
  badge: string;
  arenaOffset: number;
  powerScale: number;
  infiniteFloor: number;
  raidScore: number;
  dimensionScore: number;
  towerFloor: number;
  teamPower: number;
  chessPoints: number;
  level: number;
}

const CURATED_BOT_POOL: BotProfileTemplate[] = [
  {
    id: 'bot-kuuga-guard',
    name: '[BOT] Kuuga Sparring Unit',
    charIds: ['PR-001', 'PR-004', 'PR-007'],
    badge: 'BOT · CADET',
    arenaOffset: -70,
    powerScale: 0.8,
    infiniteFloor: 14,
    raidScore: 9800,
    dimensionScore: 2600,
    towerFloor: 15,
    teamPower: 2800,
    chessPoints: 180,
    level: 10,
  },
  {
    id: 'bot-agito-squad',
    name: '[BOT] Agito Vanguard AI',
    charIds: ['PR-002', 'PR-005', 'PR-010'],
    badge: 'BOT · CRIMSON',
    arenaOffset: 20,
    powerScale: 1.0,
    infiniteFloor: 28,
    raidScore: 19200,
    dimensionScore: 4400,
    towerFloor: 34,
    teamPower: 5200,
    chessPoints: 420,
    level: 18,
  },
  {
    id: 'bot-decade-nexus',
    name: '[BOT] Decade Nexus AI',
    charIds: ['PR-011', 'PR-008', 'PR-013'],
    badge: 'BOT · MIGHTY',
    arenaOffset: 90,
    powerScale: 1.22,
    infiniteFloor: 46,
    raidScore: 28400,
    dimensionScore: 6200,
    towerFloor: 55,
    teamPower: 8600,
    chessPoints: 760,
    level: 26,
  },
  {
    id: 'bot-zeztz-apex',
    name: '[BOT] Evolto Rift Sentinel',
    charIds: ['PR-L01', 'PR-019', 'PR-R04'],
    badge: 'BOT · SINGULARITY',
    arenaOffset: 175,
    powerScale: 1.44,
    infiniteFloor: 68,
    raidScore: 39600,
    dimensionScore: 8800,
    towerFloor: 78,
    teamPower: 13400,
    chessPoints: 1180,
    level: 36,
  },
  {
    id: 'bot-zero-one-ai',
    name: '[BOT] Zea Tactical Bot',
    charIds: ['PR-R01', 'PR-012', 'PR-018'],
    badge: 'BOT · CADET',
    arenaOffset: -25,
    powerScale: 0.92,
    infiniteFloor: 21,
    raidScore: 14500,
    dimensionScore: 3500,
    towerFloor: 25,
    teamPower: 4100,
    chessPoints: 310,
    level: 14,
  },
  {
    id: 'bot-geats-dgp',
    name: '[BOT] DGP Automaton',
    charIds: ['PR-R04', 'PR-R05', 'PR-R07'],
    badge: 'BOT · CRIMSON',
    arenaOffset: 55,
    powerScale: 1.12,
    infiniteFloor: 37,
    raidScore: 23800,
    dimensionScore: 5300,
    towerFloor: 44,
    teamPower: 6900,
    chessPoints: 580,
    level: 22,
  },
];

function cosmeticIdToBadge(cosmeticId: string): string {
  const found = ARENA_COSMETICS.find((c) => c.id === cosmeticId);
  return found ? found.badge : 'CADET';
}

export function buildArenaChallengers(params: {
  realPlayers: OnlinePlayerSnapshot[];
  myUid: string | null;
  playerRating: number;
  seed: number;
}): ArenaOpponent[] {
  const { realPlayers, myUid, playerRating, seed } = params;

  const realCandidates = realPlayers
    .filter((p) => (!myUid || p.uid !== myUid) && p.defenseTeamIds.length > 0)
    .sort((a, b) => Math.abs(a.arenaRating - playerRating) - Math.abs(b.arenaRating - playerRating));

  const rotatedReal =
    realCandidates.length > 1
      ? realCandidates.map((_, idx) => realCandidates[(idx + seed) % realCandidates.length])
      : realCandidates;

  const selectedReal: ArenaOpponent[] = rotatedReal.slice(0, 4).map((p) => {
    const ratingDiff = p.arenaRating - playerRating;
    const powerScale = Math.max(0.75, Math.min(1.8, 1 + ratingDiff / 600));
    const safeCharIds = p.defenseTeamIds.filter((id) => Boolean(CHARACTER_MAP[id]));
    const fallbackIds = safeCharIds.length > 0 ? safeCharIds : [CHARACTERS[0].id, CHARACTERS[1].id, CHARACTERS[2].id];
    return {
      id: `player-${p.uid}`,
      uid: p.uid,
      commanderName: p.displayName,
      league: getArenaLeague(p.arenaRating).league,
      rating: p.arenaRating,
      level: p.commanderLevel,
      powerScale,
      charIds: fallbackIds,
      cosmeticBadge: cosmeticIdToBadge(p.equippedCosmeticId),
      isBot: false,
      defensePower: p.defensePower || p.teamPower,
      wins: p.arenaWins,
      losses: p.arenaLosses,
      defenseUnits: p.defenseUnits.length > 0 ? p.defenseUnits : undefined,
    };
  });

  if (selectedReal.length >= 4) {
    return selectedReal;
  }

  const neededBots = 4 - selectedReal.length;
  const rotatedBots = CURATED_BOT_POOL.map(
    (_, idx) => CURATED_BOT_POOL[(idx + seed) % CURATED_BOT_POOL.length]
  ).slice(0, neededBots);

  const botOpponents: ArenaOpponent[] = rotatedBots.map((bot, slotIdx) => {
    const rating = Math.max(920, playerRating + bot.arenaOffset);
    return {
      id: `${bot.id}-${seed}-${slotIdx}`,
      commanderName: bot.name,
      league: getArenaLeague(rating).league,
      rating,
      level: Math.max(5, Math.round(10 + (rating - 1000) / 35)),
      powerScale: bot.powerScale,
      charIds: bot.charIds,
      cosmeticBadge: bot.badge,
      isBot: true,
    };
  });

  return [...selectedReal, ...botOpponents];
}

export function buildOnlineLeaderboardRows(params: {
  category: OnlineLeaderboardCategory;
  realPlayers: OnlinePlayerSnapshot[];
  save: PlayerSaveState;
  myUid: string | null;
  myDisplayName: string;
  includeBots?: boolean;
}): OnlineLeaderboardRow[] {
  const { category, realPlayers, save, myUid, myDisplayName, includeBots = true } = params;

  const getPlayerScore = (p: OnlinePlayerSnapshot): number => {
    switch (category) {
      case 'ARENA':
        return p.arenaRating;
      case 'INFINITE':
        return p.infiniteBestFloor;
      case 'RAID':
        return p.raidBestScore;
      case 'DIMENSION':
        return p.dimensionWeeklyScore;
      case 'TOWER':
        return p.towerBestFloor;
      case 'POWER':
        return p.teamPower;
      case 'CHESS':
        return p.chessPoints;
    }
  };

  const getSubLabel = (opts: {
    level: number;
    wins?: number;
    losses?: number;
    infinite?: number;
  }): string => {
    if (category === 'ARENA') {
      return `LV ${opts.level} · W/L ${opts.wins ?? 0}/${opts.losses ?? 0}`;
    }
    if (category === 'CHESS') {
      return `LV ${opts.level} · ${opts.wins ?? 0} Wins`;
    }
    return `Commander LV ${opts.level}${opts.infinite ? ` · Inf FL ${opts.infinite}` : ''}`;
  };

  const myLiveScore = (() => {
    switch (category) {
      case 'ARENA':
        return save.arena.rating;
      case 'INFINITE':
        return save.infiniteBestFloor || 0;
      case 'RAID':
        return Math.max(save.raid.dailyBestScore, save.raid.weeklyBestScore, save.raid.seasonBestScore);
      case 'DIMENSION':
        return save.dimension.weeklyScore;
      case 'TOWER':
        return Math.max(save.tower.highestFloor, save.tower.seasonBestFloor);
      case 'POWER':
        return computeTeamPower(save, save.teamIds);
      case 'CHESS':
        return save.riderChess?.chessPoints || 0;
    }
  })();

  const myLevel = getCommanderProgress(save).level;
  const selfName =
    save.playerName && save.playerName !== 'Commander'
      ? save.playerName
      : myDisplayName || 'Commander';

  const rows: OnlineLeaderboardRow[] = [];
  let selfIncluded = false;

  for (const p of realPlayers) {
    const isSelf = Boolean(myUid && p.uid === myUid);
    if (isSelf) selfIncluded = true;
    const score = isSelf ? Math.max(myLiveScore, getPlayerScore(p)) : getPlayerScore(p);
    rows.push({
      id: p.uid,
      displayName: isSelf ? `${selfName} (คุณ)` : p.displayName,
      score,
      commanderLevel: isSelf ? myLevel : p.commanderLevel,
      equippedCosmeticId: isSelf ? save.arena.equippedCosmeticId : p.equippedCosmeticId,
      isBot: false,
      isSelf,
      subLabel: getSubLabel({
        level: isSelf ? myLevel : p.commanderLevel,
        wins: category === 'CHESS' ? (isSelf ? save.riderChess?.wins || 0 : p.chessWins) : (isSelf ? save.arena.wins : p.arenaWins),
        losses: isSelf ? save.arena.losses : p.arenaLosses,
        infinite: isSelf ? save.infiniteBestFloor : p.infiniteBestFloor,
      }),
      teamIds: p.defenseTeamIds,
      profileAvatarId: isSelf ? (save.profile?.avatarCharId || p.profileAvatarId) : p.profileAvatarId,
      profileFrameId: isSelf ? (save.profile?.frameId || p.profileFrameId) : p.profileFrameId,
      profileTitle: isSelf ? getProfileTitleDef(save.profile?.titleId).label : p.profileTitle,
      snapshot: p,
    });
  }

  if (!selfIncluded) {
    rows.push({
      id: myUid || 'self-local',
      displayName: `${selfName} (คุณ)`,
      score: myLiveScore,
      commanderLevel: myLevel,
      equippedCosmeticId: save.arena.equippedCosmeticId,
      isBot: false,
      isSelf: true,
      subLabel: getSubLabel({
        level: myLevel,
        wins: category === 'CHESS' ? save.riderChess?.wins || 0 : save.arena.wins,
        losses: save.arena.losses,
        infinite: save.infiniteBestFloor,
      }),
      teamIds: save.teamIds.filter((x): x is string => Boolean(x)),
      profileAvatarId: save.profile?.avatarCharId || 'PR-001',
      profileFrameId: save.profile?.frameId || save.arena.equippedCosmeticId || 'frame-default',
      profileTitle: getProfileTitleDef(save.profile?.titleId).label,
    });
  }

  if (includeBots && rows.length < 10) {
    for (const bot of CURATED_BOT_POOL) {
      const botScore = (() => {
        switch (category) {
          case 'ARENA':
            return 1000 + bot.arenaOffset;
          case 'INFINITE':
            return bot.infiniteFloor;
          case 'RAID':
            return bot.raidScore;
          case 'DIMENSION':
            return bot.dimensionScore;
          case 'TOWER':
            return bot.towerFloor;
          case 'POWER':
            return bot.teamPower;
          case 'CHESS':
            return bot.chessPoints;
        }
      })();
      rows.push({
        id: bot.id,
        displayName: bot.name,
        score: botScore,
        commanderLevel: bot.level,
        equippedCosmeticId: 'frame-default',
        isBot: true,
        isSelf: false,
        subLabel: `AI Sparring Bot · LV ${bot.level}`,
        teamIds: bot.charIds,
      });
    }
  }

  return rows.sort((a, b) => b.score - a.score);
}

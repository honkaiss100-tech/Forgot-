import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError, isFirestoreOfflineError } from '../firebase';
import { PlayerSaveState } from '../types/game';
import { AuthSession } from './authService';
import {
  OnlinePlayerSnapshot,
  buildLocalOnlineSnapshot,
  fetchOnlinePlayerByUid,
  fetchOnlinePlayers,
  syncOnlinePlayerSnapshot,
} from './onlineService';

export interface FriendRequestRecord {
  requestId: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  fromAvatarId: string;
  fromFrameId: string;
  fromLevel: number;
  fromPower: number;
  toName: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAtMs?: number;
}

export interface FriendshipRecord {
  pairId: string;
  memberUids: [string, string];
  friendUid: string;
  requestId: string;
  acceptedByUid: string;
  createdAtMs?: number;
}

export interface FriendOverviewData {
  friends: OnlinePlayerSnapshot[];
  friendshipsByUid: Record<string, FriendshipRecord>;
  incomingRequests: FriendRequestRecord[];
  outgoingRequests: FriendRequestRecord[];
}

function sanitizeUid(uid: string): string {
  return uid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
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

export function getFriendshipPairId(uidA: string, uidB: string): {
  pairId: string;
  memberUids: [string, string];
} {
  const a = sanitizeUid(uidA);
  const b = sanitizeUid(uidB);
  const sorted = a < b ? ([a, b] as [string, string]) : ([b, a] as [string, string]);
  return {
    pairId: `${sorted[0]}_${sorted[1]}`,
    memberUids: sorted,
  };
}

function parseFriendRequest(raw: Record<string, unknown>, id: string): FriendRequestRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const fromUid = typeof raw.fromUid === 'string' ? raw.fromUid : '';
  const toUid = typeof raw.toUid === 'string' ? raw.toUid : '';
  if (!fromUid || !toUid) return null;
  const createdRaw = raw.createdAt as Timestamp | undefined;
  return {
    requestId: typeof raw.requestId === 'string' && raw.requestId ? raw.requestId : id,
    fromUid,
    toUid,
    fromName: typeof raw.fromName === 'string' ? raw.fromName : 'Commander',
    fromAvatarId: typeof raw.fromAvatarId === 'string' ? raw.fromAvatarId : 'PR-001',
    fromFrameId: typeof raw.fromFrameId === 'string' ? raw.fromFrameId : 'frame-default',
    fromLevel: typeof raw.fromLevel === 'number' ? raw.fromLevel : 1,
    fromPower: typeof raw.fromPower === 'number' ? raw.fromPower : 0,
    toName: typeof raw.toName === 'string' ? raw.toName : 'Commander',
    status:
      raw.status === 'accepted' || raw.status === 'rejected' ? raw.status : 'pending',
    createdAtMs:
      createdRaw && typeof createdRaw.toMillis === 'function' ? createdRaw.toMillis() : undefined,
  };
}

export async function fetchFriendsOverview(myUid: string): Promise<FriendOverviewData> {
  const safeUid = sanitizeUid(myUid);

  const friendshipsByUid: Record<string, FriendshipRecord> = {};
  const incomingRequests: FriendRequestRecord[] = [];
  const outgoingRequests: FriendRequestRecord[] = [];

  try {
    const fsQuery = query(
      collection(db, 'friendships'),
      where('memberUids', 'array-contains', safeUid),
      limit(50)
    );
    const fsSnap = await getDocs(fsQuery);
    for (const d of fsSnap.docs) {
      const raw = d.data() as Record<string, unknown>;
      const members = Array.isArray(raw.memberUids)
        ? raw.memberUids.filter((x): x is string => typeof x === 'string')
        : [];
      if (members.length !== 2) continue;
      const friendUid = members[0] === safeUid ? members[1] : members[0];
      if (!friendUid || friendUid === safeUid) continue;
      const createdRaw = raw.createdAt as Timestamp | undefined;
      friendshipsByUid[friendUid] = {
        pairId: typeof raw.pairId === 'string' ? raw.pairId : d.id,
        memberUids: [members[0], members[1]],
        friendUid,
        requestId: typeof raw.requestId === 'string' ? raw.requestId : '',
        acceptedByUid: typeof raw.acceptedByUid === 'string' ? raw.acceptedByUid : '',
        createdAtMs:
          createdRaw && typeof createdRaw.toMillis === 'function' ? createdRaw.toMillis() : undefined,
      };
    }
  } catch (error) {
    if (!isFirestoreOfflineError(error)) {
      handleFirestoreError(error, OperationType.LIST, 'friendships');
    }
  }

  try {
    const [inSnap, outSnap] = await Promise.all([
      getDocs(query(collection(db, 'friend_requests'), where('toUid', '==', safeUid), limit(30))),
      getDocs(query(collection(db, 'friend_requests'), where('fromUid', '==', safeUid), limit(30))),
    ]);
    for (const d of inSnap.docs) {
      const parsed = parseFriendRequest(d.data() as Record<string, unknown>, d.id);
      if (parsed && parsed.status === 'pending') incomingRequests.push(parsed);
    }
    for (const d of outSnap.docs) {
      const parsed = parseFriendRequest(d.data() as Record<string, unknown>, d.id);
      if (parsed && parsed.status === 'pending') outgoingRequests.push(parsed);
    }
  } catch (error) {
    if (!isFirestoreOfflineError(error)) {
      handleFirestoreError(error, OperationType.LIST, 'friend_requests');
    }
  }

  // Hydrate friends' live online_players profiles
  const friendUids = Object.keys(friendshipsByUid);
  const friends: OnlinePlayerSnapshot[] = [];
  if (friendUids.length > 0) {
    let poolMap: Record<string, OnlinePlayerSnapshot> = {};
    try {
      const poolRes = await fetchOnlinePlayers('POWER', false);
      poolMap = Object.fromEntries(poolRes.players.map((p) => [p.uid, p]));
    } catch {
      poolMap = {};
    }

    const hydrated = await Promise.all(
      friendUids.map(async (fUid) => {
        if (poolMap[fUid]) return poolMap[fUid];
        try {
          return await fetchOnlinePlayerByUid(fUid);
        } catch {
          return null;
        }
      })
    );

    for (const snap of hydrated) {
      if (snap) friends.push(snap);
    }
  }

  friends.sort((a, b) => b.teamPower - a.teamPower);

  return {
    friends,
    friendshipsByUid,
    incomingRequests,
    outgoingRequests,
  };
}

export async function searchOnlinePlayers(
  searchText: string,
  excludeUid: string | null
): Promise<OnlinePlayerSnapshot[]> {
  const path = 'online_players';
  try {
    const res = await fetchOnlinePlayers('POWER', true);
    const term = searchText.trim().toLowerCase();
    const list = res.players.filter((p) => !excludeUid || p.uid !== excludeUid);
    if (!term) return list;
    return list.filter(
      (p) =>
        p.displayName.toLowerCase().includes(term) ||
        p.friendCode.toLowerCase().includes(term) ||
        p.uid.toLowerCase().includes(term)
    );
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendFriendRequest(
  session: AuthSession,
  save: PlayerSaveState,
  target: OnlinePlayerSnapshot
): Promise<'SENT' | 'AUTO_ACCEPTED' | 'ALREADY_FRIENDS'> {
  if (session.mode !== 'FIREBASE' || !session.uid || !session.emailVerified) {
    throw new Error('กรุณาเข้าสู่ระบบและยืนยันบัญชีเพื่อเพิ่มเพื่อน');
  }
  const fromUid = sanitizeUid(session.uid);
  const toUid = sanitizeUid(target.uid);
  if (fromUid === toUid) {
    throw new Error('ไม่สามารถส่งคำขอเป็นเพื่อนถึงตัวเองได้');
  }

  // Ensure sender's online_players doc exists & is up-to-date
  await syncOnlinePlayerSnapshot(session, save);

  const { pairId } = getFriendshipPairId(fromUid, toUid);
  const fsRef = doc(db, 'friendships', pairId);
  try {
    const existingFs = await getDoc(fsRef);
    if (existingFs.exists()) {
      return 'ALREADY_FRIENDS';
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `friendships/${pairId}`);
  }

  // If target already sent us a pending request, accept it immediately!
  const reverseReqId = `${toUid}_${fromUid}`;
  const reverseReqRef = doc(db, 'friend_requests', reverseReqId);
  try {
    const reverseSnap = await getDoc(reverseReqRef);
    if (reverseSnap.exists()) {
      const parsedReverse = parseFriendRequest(reverseSnap.data() as Record<string, unknown>, reverseReqId);
      if (parsedReverse && parsedReverse.status === 'pending') {
        await acceptFriendRequest(session, parsedReverse);
        return 'AUTO_ACCEPTED';
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `friend_requests/${reverseReqId}`);
  }

  const localSnap = buildLocalOnlineSnapshot(session, save);
  const requestId = `${fromUid}_${toUid}`;
  const reqRef = doc(db, 'friend_requests', requestId);
  const path = `friend_requests/${requestId}`;

  try {
    const existingReq = await getDoc(reqRef);
    if (existingReq.exists()) {
      const parsed = parseFriendRequest(existingReq.data() as Record<string, unknown>, requestId);
      if (parsed && parsed.status !== 'pending') {
        // Clear stale non-pending request doc before creating a fresh pending request
        await deleteDoc(reqRef);
      }
    }

    await setDoc(reqRef, {
      requestId,
      fromUid,
      toUid,
      fromName: truncateUtf8(localSnap.displayName, 64) || 'Commander',
      fromAvatarId: localSnap.profileAvatarId.slice(0, 32),
      fromFrameId: localSnap.profileFrameId.slice(0, 64),
      fromLevel: localSnap.commanderLevel,
      fromPower: localSnap.teamPower,
      toName: truncateUtf8(target.displayName || 'Commander', 64) || 'Commander',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return 'SENT';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function acceptFriendRequest(
  session: AuthSession,
  req: FriendRequestRecord
): Promise<void> {
  if (session.mode !== 'FIREBASE' || !session.uid || !session.emailVerified) {
    throw new Error('กรุณาเข้าสู่ระบบและยืนยันบัญชี');
  }
  const myUid = sanitizeUid(session.uid);
  if (req.toUid !== myUid) {
    throw new Error('คุณไม่ใช่ผู้รับคำขอเป็นเพื่อนนี้');
  }

  const { pairId, memberUids } = getFriendshipPairId(req.fromUid, req.toUid);
  const fsRef = doc(db, 'friendships', pairId);
  const reqRef = doc(db, 'friend_requests', req.requestId);

  try {
    const batch = writeBatch(db);
    batch.set(fsRef, {
      pairId,
      memberUids,
      requestId: req.requestId,
      acceptedByUid: myUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(reqRef, {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `friendships/${pairId}`);
  }
}

export async function rejectOrCancelFriendRequest(requestId: string): Promise<void> {
  const path = `friend_requests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'friend_requests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const a = sanitizeUid(myUid);
  const b = sanitizeUid(friendUid);
  const { pairId } = getFriendshipPairId(a, b);
  try {
    await deleteDoc(doc(db, 'friendships', pairId));
    // Clean up any leftover request docs in either direction
    await Promise.all([
      deleteDoc(doc(db, 'friend_requests', `${a}_${b}`)).catch(() => {}),
      deleteDoc(doc(db, 'friend_requests', `${b}_${a}`)).catch(() => {}),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendships/${pairId}`);
  }
}

import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
} from '../firebase';
import { PlayerSaveState } from '../types/game';
import { getCommanderProgress, normalizeSaveState } from '../utils/gameLogic';

export type AuthProviderKind = 'google' | 'password' | 'guest';

export interface AuthSession {
  mode: 'FIREBASE' | 'GUEST' | 'SIGNED_OUT';
  uid: string | null;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  provider: AuthProviderKind | null;
  emailVerified: boolean;
}

const GUEST_SESSION_KEY = 'pixel_rider_guest_session_v1';

export function getSavedGuestPreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(GUEST_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSavedGuestPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(GUEST_SESSION_KEY, '1');
    } else {
      window.localStorage.removeItem(GUEST_SESSION_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
}

export function getCurrentHostname(): string {
  if (typeof window === 'undefined') return '';
  return window.location.hostname || '';
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    Boolean(nav.standalone) ||
    window.matchMedia?.('(display-mode: standalone)').matches === true
  );
}

export function userToAuthSession(user: User | null, guestActive: boolean): AuthSession {
  if (user) {
    const providerId = user.providerData?.[0]?.providerId || 'password';
    const provider: AuthProviderKind = providerId.includes('google') ? 'google' : 'password';
    return {
      mode: 'FIREBASE',
      uid: user.uid,
      displayName: user.displayName || user.email?.split('@')[0] || 'Commander',
      email: user.email,
      photoURL: user.photoURL,
      provider,
      emailVerified: Boolean(user.emailVerified),
    };
  }
  if (guestActive) {
    return {
      mode: 'GUEST',
      uid: null,
      displayName: 'Guest Commander',
      email: null,
      photoURL: null,
      provider: 'guest',
      emailVerified: false,
    };
  }
  return {
    mode: 'SIGNED_OUT',
    uid: null,
    displayName: 'Commander',
    email: null,
    photoURL: null,
    provider: null,
    emailVerified: false,
  };
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

function buildGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export async function loginWithGoogle(): Promise<User> {
  const provider = buildGoogleProvider();
  if (isStandalonePwa()) {
    await signInWithRedirect(auth, provider);
    // Page navigates away in redirect flow; return currentUser if immediately available
    if (auth.currentUser) {
      setSavedGuestPreference(false);
      return auth.currentUser;
    }
    throw new Error('กำลังเปลี่ยนหน้าไปยัง Google...');
  }
  const cred = await signInWithPopup(auth, provider);
  setSavedGuestPreference(false);
  return cred.user;
}

export async function loginWithGoogleRedirect(): Promise<void> {
  const provider = buildGoogleProvider();
  setSavedGuestPreference(false);
  await signInWithRedirect(auth, provider);
}

export async function completeGoogleRedirectResult(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      setSavedGuestPreference(false);
      return result.user;
    }
    return null;
  } catch (err) {
    console.warn('Google redirect completion notice:', err);
    return null;
  }
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  setSavedGuestPreference(false);
  return cred.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  username: string
): Promise<User> {
  const cleanName = username.trim().slice(0, 64) || email.split('@')[0] || 'Commander';
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: cleanName });
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Verification email optional if throttled
  }
  setSavedGuestPreference(false);
  return cred.user;
}

export async function sendResetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerification(): Promise<void> {
  if (!auth.currentUser) return;
  await sendEmailVerification(auth.currentUser);
}

export async function logoutAccount(): Promise<void> {
  setSavedGuestPreference(false);
  if (auth.currentUser) {
    await signOut(auth);
  }
}

function sanitizeForFirestore<T>(value: T): T {
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeForFirestore(v);
      }
    }
    return out as T;
  }
  return value;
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

export async function loadCloudSave(uid: string): Promise<PlayerSaveState | null> {
  const safeUid = sanitizeUid(uid);
  const path = `users/${safeUid}/saves/main`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'saves', 'main'));
    if (!snap.exists()) return null;
    const data = snap.data() as { saveData?: Partial<PlayerSaveState> };
    if (!data?.saveData || typeof data.saveData !== 'object') return null;
    return normalizeSaveState(data.saveData);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncCloudSave(
  session: AuthSession,
  save: PlayerSaveState
): Promise<'SYNCED' | 'SKIPPED_UNVERIFIED' | 'SKIPPED_GUEST'> {
  if (session.mode !== 'FIREBASE' || !session.uid) {
    return 'SKIPPED_GUEST';
  }
  if (!session.emailVerified) {
    return 'SKIPPED_UNVERIFIED';
  }

  const safeUid = sanitizeUid(session.uid);
  const displayName = truncateUtf8(session.displayName || save.playerName || 'Commander', 64) || 'Commander';
  const playerName = truncateUtf8(save.playerName || displayName, 64) || displayName;
  const commanderLevel = Math.max(1, Math.min(100, getCommanderProgress(save).level));
  const infiniteBestFloor = Math.max(0, Math.min(100000, save.infiniteBestFloor || 0));
  const infiniteFloor = Math.max(1, Math.min(100000, save.infiniteFloor || 1));
  const provider: AuthProviderKind = session.provider || 'google';
  const cleanSave = sanitizeForFirestore(save);

  const profileRef = doc(db, 'users', safeUid);
  const profilePath = `users/${safeUid}`;
  try {
    const existingProfile = await getDoc(profileRef);
    if (!existingProfile.exists()) {
      await setDoc(profileRef, {
        uid: safeUid,
        displayName,
        provider,
        commanderLevel,
        infiniteBestFloor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(profileRef, {
        displayName,
        provider,
        commanderLevel,
        infiniteBestFloor,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  if (session.email) {
    const privateRef = doc(db, 'users', safeUid, 'private', 'info');
    const privatePath = `users/${safeUid}/private/info`;
    const safeEmail = truncateUtf8(session.email, 160);
    try {
      const existingPrivate = await getDoc(privateRef);
      if (!existingPrivate.exists()) {
        await setDoc(privateRef, {
          uid: safeUid,
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(privateRef, {
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }

  const saveRef = doc(db, 'users', safeUid, 'saves', 'main');
  const savePath = `users/${safeUid}/saves/main`;
  try {
    const existingSave = await getDoc(saveRef);
    if (!existingSave.exists()) {
      await setDoc(saveRef, {
        uid: safeUid,
        playerName,
        commanderLevel,
        infiniteFloor,
        saveData: cleanSave,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(saveRef, {
        playerName,
        commanderLevel,
        infiniteFloor,
        saveData: cleanSave,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, savePath);
  }

  return 'SYNCED';
}

export function getAuthErrorCode(error: unknown): string {
  return (error as { code?: string })?.code || '';
}

export function mapAuthErrorToThai(error: unknown): string {
  const code = getAuthErrorCode(error);
  const msg = error instanceof Error ? error.message : String(error);
  const host = getCurrentHostname();
  if (code === 'auth/unauthorized-domain') {
    return `โดเมน "${host || 'ปัจจุบัน'}" ยังไม่ได้รับอนุญาตใน Firebase Authentication (ต้องเพิ่มโดเมนนี้ใน Firebase Console > Authentication > Settings > Authorized domains)`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'ปิดหน้าต่าง Google Sign-In ก่อนเสร็จสิ้น กรุณาลองใหม่อีกครั้ง';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'มีหน้าต่างเข้าสู่ระบบเปิดซ้อนอยู่ กรุณากดลองใหม่อีกครั้ง';
  }
  if (code === 'auth/popup-blocked') {
    return 'เบราว์เซอร์บล็อกหน้าต่าง Popup (พบบ่อยบน Safari iPad/iPhone) สามารถกดปุ่ม "เข้าสู่ระบบ Google แบบเปลี่ยนหน้า" ด้านล่างได้ทันที';
  }
  if (code === 'auth/network-request-failed') {
    return 'เชื่อมต่อเครือข่ายไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
  }
  if (code === 'auth/invalid-email') {
    return 'รูปแบบอีเมลไม่ถูกต้อง';
  }
  if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
    return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  }
  if (code === 'auth/email-already-in-use') {
    return 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบหรือใช้อีเมลอื่น';
  }
  if (code === 'auth/weak-password') {
    return 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
  }
  if (code === 'auth/too-many-requests') {
    return 'มีการลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'ผู้ให้บริการ Login นี้ยังไม่ได้เปิดใช้งานใน Firebase Console (Authentication > Sign-in method)';
  }
  return msg || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ';
}

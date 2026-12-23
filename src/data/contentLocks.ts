import type { RelicSetId, WishBannerId } from '../types/game';

/**
 * Temporary content lock switch.
 * Set to false when Reiwa Riders, Event characters, Mythic Event,
 * and their exclusive equipment sets are ready to reopen.
 */
export const LOCK_REIWA_AND_EVENT_CONTENT = true;

/** All Reiwa-era Kamen Riders (Zero-One through My-th + Zeztz) */
export const LOCKED_REIWA_CHAR_IDS = new Set<string>([
  'PR-L01', // Zeztz
  'PR-R01', // Zero-One
  'PR-R02', // Saber
  'PR-R03', // Revi
  'PR-R04', // Geats
  'PR-R05', // Gotchard
  'PR-R06', // Gavv
  'PR-R07', // My-th
]);

/** All Event-exclusive characters (My-th Event) */
export const LOCKED_EVENT_CHAR_IDS = new Set<string>([
  'PR-M01', // RID
  'PR-M02', // Mao (Cristal)
]);

/** Combined locked character IDs */
export const LOCKED_CHAR_IDS = new Set<string>(
  LOCK_REIWA_AND_EVENT_CONTENT
    ? [...Array.from(LOCKED_REIWA_CHAR_IDS), ...Array.from(LOCKED_EVENT_CHAR_IDS)]
    : []
);

/** Exclusive relic sets belonging to locked Reiwa & Event characters */
export const LOCKED_RELIC_SET_IDS = new Set<RelicSetId>(
  LOCK_REIWA_AND_EVENT_CONTENT
    ? [
        'zeztz-dream',
        'rid-breaker',
        'mao-crystal',
        'zeroone-rising',
        'saber-rekka',
        'revi-vistamp',
        'geats-desire',
        'gotchard-alchemy',
        'gavv-gochizo',
        'myth-chronicle',
      ]
    : []
);

/** Locked gacha banners (My-th & Reiwa event wish banner) */
export const LOCKED_WISH_BANNER_IDS = new Set<WishBannerId>(
  LOCK_REIWA_AND_EVENT_CONTENT ? ['MYTHIC'] : []
);

/** Global flag for disabling the Mythic & Reiwa Special Event activity */
export const MYTHIC_EVENT_DISABLED = LOCK_REIWA_AND_EVENT_CONTENT;

export function isCharLocked(charId?: string | null): boolean {
  if (!charId) return false;
  return LOCKED_CHAR_IDS.has(charId);
}

export function isRelicSetLocked(setId?: RelicSetId | string | null): boolean {
  if (!setId) return false;
  return LOCKED_RELIC_SET_IDS.has(setId as RelicSetId);
}

export function isWishBannerLocked(bannerId?: WishBannerId | null): boolean {
  if (!bannerId) return false;
  return LOCKED_WISH_BANNER_IDS.has(bannerId);
}

export function getCharLockReasonTh(charId?: string | null): string {
  if (!charId) return '';
  if (LOCKED_EVENT_CHAR_IDS.has(charId)) return 'ตัวละครอีเวนต์ · ปิดใช้งานชั่วคราว';
  if (LOCKED_REIWA_CHAR_IDS.has(charId)) return 'ไรเดอร์ยุคเรวะ · ล็อกไว้ชั่วคราว';
  return 'ปิดใช้งานชั่วคราว';
}

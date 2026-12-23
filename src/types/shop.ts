import { ItemIconId } from '../components/ItemIcon';
import { EquipSlot, RelicSetId } from './game';

export type ShopCategoryId =
  | 'FEATURED'
  | 'SPECIAL_PACKS'
  | 'GEM_CENTER'
  | 'GOLD_EXCHANGE'
  | 'RIDER_GEAR'
  | 'MATERIALS'
  | 'EXCHANGE'
  | 'DAILY_SUPPLY'
  | 'RIDER_PASS';

export type ShopCurrencyType =
  | 'THB_PREVIEW'
  | 'GEM'
  | 'GOLD'
  | 'DIMENSION_COIN'
  | 'RAID_COIN'
  | 'TOWER_MEDAL'
  | 'ARENA_POINT'
  | 'CHESS_POINT'
  | 'FREE_PREVIEW';

export type ShopAvailabilityStatus =
  | 'COMING_SOON'
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'LOCKED';

/**
 * Future server-verified transaction lifecycle states.
 * All real-money transitions are strictly disabled while REAL_MONEY_PURCHASE_ENABLED = false.
 */
export type FuturePurchaseState =
  | 'Unavailable'
  | 'Available'
  | 'Pending'
  | 'Processing'
  | 'Success'
  | 'Failed'
  | 'Cancelled'
  | 'Refunded';

export interface ShopFeatureFlags {
  readonly SHOP_UI_ENABLED: boolean;
  readonly REAL_MONEY_PURCHASE_ENABLED: boolean;
  readonly PREMIUM_PAYMENT_ENABLED: boolean;
}

export interface ShopCategoryMeta {
  readonly id: ShopCategoryId;
  readonly code: string;
  readonly labelEn: string;
  readonly labelTh: string;
  readonly subtitleTh: string;
  readonly accentHex: string;
  readonly availability: ShopAvailabilityStatus;
  readonly isPreviewOnly: boolean;
}

export interface ShopProductContent {
  readonly id: string;
  readonly labelEn: string;
  readonly labelTh: string;
  readonly quantity: number;
  readonly iconId?: ItemIconId;
  readonly relicPreview?: {
    readonly setId: RelicSetId;
    readonly slot: EquipSlot;
  };
}

export interface ShopProductItem {
  readonly id: string;
  readonly sku: string;
  readonly category: Exclude<ShopCategoryId, 'RIDER_PASS'>;
  readonly nameEn: string;
  readonly nameTh: string;
  readonly descriptionEn: string;
  readonly descriptionTh: string;
  readonly rarity: 'R' | 'SR' | 'SSR' | 'UR' | 'SECRET';
  readonly currencyType: ShopCurrencyType;
  readonly priceAmount: number;
  readonly priceDisplay: string;
  readonly availability: ShopAvailabilityStatus;
  readonly isPreviewOnly: true;
  readonly purchaseLimitLabelTh: string;
  readonly purchaseLimitLabelEn: string;
  readonly durationLabelTh?: string;
  readonly durationLabelEn?: string;
  readonly badgeText?: string;
  readonly gemTier?: 1 | 2 | 3 | 4 | 5 | 6;
  readonly gemAmount?: number;
  readonly futureBonusSlotNote?: string;
  readonly primaryIconId?: ItemIconId;
  readonly relicPreview?: {
    readonly setId: RelicSetId;
    readonly slot: EquipSlot;
  };
  readonly contents: ReadonlyArray<ShopProductContent>;
}

export interface RiderPassPreview {
  readonly id: string;
  readonly sku: string;
  readonly titleEn: string;
  readonly titleTh: string;
  readonly subtitleTh: string;
  readonly pricePreviewLabel: string;
  readonly durationDays: number;
  readonly availability: ShopAvailabilityStatus;
  readonly isPreviewOnly: true;
  readonly instantRewards: ReadonlyArray<ShopProductContent>;
  readonly dailyRewards: ReadonlyArray<ShopProductContent>;
}

export interface PurchaseAttemptRequest {
  readonly productId: string;
  readonly sku: string;
  readonly currencyType: ShopCurrencyType;
  readonly idempotencyKey: string;
  readonly requestedAtIso: string;
}

export interface PurchaseAttemptResult {
  readonly state: FuturePurchaseState;
  readonly code:
    | 'REAL_MONEY_DISABLED'
    | 'PREVIEW_ONLY'
    | 'UNAVAILABLE'
    | 'NOT_IMPLEMENTED';
  readonly messageTh: string;
  readonly messageEn: string;
  readonly idempotencyKey: string;
  readonly transactionRef: null;
}

/**
 * Contract for future backend-verified receipt processing.
 * Prevents duplicate currency grants across retries/replays.
 */
export interface ServerReceiptVerificationPayload {
  readonly providerId: string;
  readonly storeReceiptToken: string;
  readonly productSku: string;
  readonly idempotencyKey: string;
  readonly clientTimestampIso: string;
}

export interface IdempotencyRecord {
  readonly idempotencyKey: string;
  readonly productSku: string;
  readonly state: FuturePurchaseState;
  readonly verifiedByServer: boolean;
}

/**
 * Decoupled payment provider interface.
 * No real payment gateway, bank info, credit card fields, or QR generation exist in V1.0.
 */
export interface PaymentProviderInterface {
  readonly providerId: string;
  readonly isEnabled: boolean;
  getAvailability(product: Pick<ShopProductItem, 'currencyType' | 'availability' | 'isPreviewOnly'>): FuturePurchaseState;
  requestPurchase(request: PurchaseAttemptRequest): Promise<PurchaseAttemptResult>;
  verifyServerReceipt(payload: ServerReceiptVerificationPayload): Promise<PurchaseAttemptResult>;
}

import { SHOP_FEATURE_FLAGS } from '../data/shopCatalog';
import {
  FuturePurchaseState,
  PaymentProviderInterface,
  PurchaseAttemptRequest,
  PurchaseAttemptResult,
  ServerReceiptVerificationPayload,
  ShopProductItem,
} from '../types/shop';

/**
 * Creates a deterministic-format client correlation key for future server idempotency checks.
 * Never grants currency or persists fake transactions.
 */
export function createClientIdempotencyKey(sku: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `preview-${sku}-${Date.now().toString(36)}-${randomPart}`;
}

/**
 * Safe V1.0 UI-only payment provider.
 * Real-money checkout, credit card collection, bank accounts, QR payment generation,
 * and automatic currency grants are strictly disabled.
 */
class DisabledPaymentProvider implements PaymentProviderInterface {
  readonly providerId = 'disabled-ui-preview';
  readonly isEnabled = SHOP_FEATURE_FLAGS.REAL_MONEY_PURCHASE_ENABLED;

  getAvailability(
    product: Pick<ShopProductItem, 'currencyType' | 'availability' | 'isPreviewOnly'>
  ): FuturePurchaseState {
    if (
      product.isPreviewOnly ||
      product.availability === 'COMING_SOON' ||
      product.availability === 'UNAVAILABLE' ||
      product.availability === 'LOCKED'
    ) {
      return 'Unavailable';
    }
    if (
      product.currencyType === 'THB_PREVIEW' &&
      !SHOP_FEATURE_FLAGS.REAL_MONEY_PURCHASE_ENABLED
    ) {
      return 'Unavailable';
    }
    return 'Unavailable';
  }

  async requestPurchase(request: PurchaseAttemptRequest): Promise<PurchaseAttemptResult> {
    if (
      request.currencyType === 'THB_PREVIEW' &&
      !SHOP_FEATURE_FLAGS.REAL_MONEY_PURCHASE_ENABLED
    ) {
      return {
        state: 'Unavailable',
        code: 'REAL_MONEY_DISABLED',
        messageTh:
          'ระบบเติมเงินจริงยังไม่เปิดให้บริการ (โหมดตัวอย่าง UI เท่านั้น · ไม่มีการหักเงินหรือเพิ่มสกุลเงิน)',
        messageEn:
          'Real-money purchases are currently disabled (UI preview only · no charge or currency grant).',
        idempotencyKey: request.idempotencyKey,
        transactionRef: null,
      };
    }

    return {
      state: 'Unavailable',
      code: 'PREVIEW_ONLY',
      messageTh:
        'สินค้านี้เป็นข้อมูลตัวอย่าง (COMING SOON) ยังไม่เปิดให้ซื้อหรือแลกเปลี่ยนในเวอร์ชันนี้',
      messageEn:
        'This item is preview-only (COMING SOON) and cannot be purchased or exchanged yet.',
      idempotencyKey: request.idempotencyKey,
      transactionRef: null,
    };
  }

  async verifyServerReceipt(
    payload: ServerReceiptVerificationPayload
  ): Promise<PurchaseAttemptResult> {
    return {
      state: 'Unavailable',
      code: 'NOT_IMPLEMENTED',
      messageTh:
        'ยังไม่มีระบบตรวจสอบใบเสร็จฝั่งเซิร์ฟเวอร์ในเวอร์ชันนี้',
      messageEn:
        'Server-side receipt verification is not active in this version.',
      idempotencyKey: payload.idempotencyKey,
      transactionRef: null,
    };
  }
}

export const paymentProvider: PaymentProviderInterface = new DisabledPaymentProvider();

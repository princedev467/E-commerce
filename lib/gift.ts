/**
 * Gift options at checkout (Day 23): optional gift wrapping for the
 * whole order plus a free gift message card.
 *
 * The wrap fee lives here only — checkout displays it, the order API
 * re-derives it server-side from the same constant (a client-sent
 * amount is never trusted), and the fee actually charged is stored on
 * the order row so history, tracking and the invoice always show what
 * was paid even if the fee changes later. Coupons discount the items
 * subtotal only; the wrap fee is added after the discount.
 */

/** Flat gift-wrapping fee per order, in paise (₹99). */
export const GIFT_WRAP_FEE_IN_PAISE = 9900;

/** Longest gift message a buyer can write on the card. */
export const GIFT_MESSAGE_MAX_LENGTH = 200;

/** Fee charged for an order with (or without) gift wrapping. */
export function giftWrapFeeInPaise(giftWrap: boolean): number {
  return giftWrap ? GIFT_WRAP_FEE_IN_PAISE : 0;
}

/** True when an order carries any gift option worth showing. */
export function hasGiftOptions(order: {
  giftWrap: boolean;
  giftMessage: string | null;
}): boolean {
  return order.giftWrap || Boolean(order.giftMessage?.trim());
}

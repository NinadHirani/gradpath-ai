import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyPaymentSignature(body: Uint8Array, signature: string | null, secret: string): boolean {
  if (!secret || !signature || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}
const validId = (value: unknown, prefix: string): value is string =>
  typeof value === 'string' && value.startsWith(prefix) && /^[A-Za-z0-9_]{5,100}$/.test(value);
const obj = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

export function parsePaymentEvent(value: unknown, account: string, eventId: string | null) {
  const event = obj(value);
  if (!eventId || !/^[A-Za-z0-9_-]{1,128}$/.test(eventId) || !account || event.account_id !== account) {
    throw new Error('Invalid event identity');
  }
  const type = event.event;
  if (type !== 'payment.captured' && type !== 'order.paid' && type !== 'refund.processed') return null;
  const payload = obj(event.payload);
  const entity = obj(obj(payload.payment).entity);
  const refund = obj(obj(payload.refund).entity);
  const paymentId = type === 'refund.processed' ? refund.payment_id : entity.id;
  if (!validId(paymentId, 'pay_')) throw new Error('Invalid payment ID');
  if (type === 'refund.processed' && (refund.status !== 'processed' || !validId(refund.id, 'rfnd_'))) {
    throw new Error('Invalid refund');
  }
  if (type === 'order.paid' && obj(obj(payload.order).entity).id !== entity.order_id) {
    throw new Error('Inconsistent order');
  }
  return { eventId, paymentId, type };
}

/** Use the provider's current payment state, not the potentially stale event snapshot. */
export function validatePaymentState(value: unknown, paymentId: string) {
  const p = obj(value);
  if (p.id !== paymentId || !validId(p.order_id, 'order_') || p.currency !== 'INR' ||
      p.amount !== 9900 || !Number.isSafeInteger(p.amount_refunded) ||
      Number(p.amount_refunded) < 0 || Number(p.amount_refunded) > 9900 ||
      (p.status !== 'captured' && p.status !== 'refunded') ||
      (p.status === 'captured' && p.captured !== true) ||
      (p.status === 'refunded' && p.amount_refunded !== 9900)) {
    throw new Error('Unexpected payment state');
  }
  return { orderId: p.order_id, paymentId, amountPaise: 9900, refundedPaise: Number(p.amount_refunded) };
}

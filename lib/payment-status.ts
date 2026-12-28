/** Only a verified, active grant is confirmation. A checkout callback is not proof. */
export type CheckoutStatus = 'pending' | 'active' | 'refunded' | 'failed' | 'expired';
export function isProviderOrderId(value: unknown): value is string {
  return typeof value === 'string' && /^order_[A-Za-z0-9_]{1,94}$/.test(value);
}
export function checkoutStatus(
  paymentStatus: unknown,
  subscription: { status: unknown; expires_at: unknown } | null,
  now = Date.now(),
): CheckoutStatus {
  if (paymentStatus === 'refunded') return 'refunded';
  if (paymentStatus === 'failed') return 'failed';
  if (paymentStatus !== 'success' || !subscription) return 'pending';
  if (subscription.status === 'cancelled' || subscription.status === 'expired') return 'expired';
  if (subscription.status !== 'active' || typeof subscription.expires_at !== 'string') return 'pending';
  const expiry = Date.parse(subscription.expires_at);
  if (!Number.isFinite(expiry)) return 'pending';
  return expiry > now ? 'active' : 'expired';
}
const isStatus = (value: unknown): value is CheckoutStatus =>
  value === 'pending' || value === 'active' || value === 'refunded' || value === 'failed' || value === 'expired';

export async function waitForCheckoutStatus(orderId: string, options: {
  fetcher?: typeof fetch;
  delay?: (ms: number) => Promise<void>;
  attempts?: number;
} = {}): Promise<CheckoutStatus> {
  if (!isProviderOrderId(orderId)) return 'pending';
  const fetcher = options.fetcher ?? fetch;
  const delay = options.delay ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const attempts = Math.max(1, Math.min(6, options.attempts ?? 6));
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetcher('/api/razorpay/order-status?orderId=' + encodeURIComponent(orderId), {
        cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(5000),
      });
      if (res.status === 401 || res.status === 404) return 'pending';
      if (res.ok) {
        const data = await res.json();
        if (isStatus(data.status) && data.status !== 'pending') return data.status;
      }
    } catch {
      // Transient failure is not payment failure; show pending instead.
    }
    if (i + 1 < attempts) await delay(1500);
  }
  return 'pending';
}

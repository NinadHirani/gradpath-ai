/** UTC attempt budgets. Sandbox paid-pass budgets are not live commercial terms. */
export const DAILY_LIMITS = {
  chat_messages: 5, documents_uploaded: 2, roadmaps_generated: 1,
  study_plans_generated: 1, topic_notes_generated: 3,
} as const;
export const SANDBOX_LIMITS = {
  chat_messages: 30, documents_uploaded: 20, roadmaps_generated: 10,
  study_plans_generated: 5, topic_notes_generated: 10,
} as const;
export type CreditType = keyof typeof DAILY_LIMITS;
export type QuotaPlan = 'free' | 'sandbox' | 'legacy';
export type SubscriptionTier = 'free' | 'premium' | 'pro';
export interface Entitlement {
  tier: SubscriptionTier;
  status: 'active' | 'expired' | 'cancelled';
  quotaPlan: QuotaPlan;
  expiresAt?: string;
  billingCycle?: 'monthly' | 'annual';
}
export interface QuotaDecision extends Entitlement {
  allowed: boolean;
  used: number;
  limit: number | null;
  remaining: number | null;
  resetAt: string;
}
export function isCreditType(value: unknown): value is CreditType {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(DAILY_LIMITS, value);
}
export function isEntitlement(value: unknown): value is Entitlement {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (!(v.tier === 'free' || v.tier === 'premium' || v.tier === 'pro')
    || !(v.status === 'active' || v.status === 'expired' || v.status === 'cancelled')
    || !(v.quotaPlan === 'free' || v.quotaPlan === 'sandbox' || v.quotaPlan === 'legacy')) return false;
  if (v.tier === 'free') return v.quotaPlan === 'free';
  return v.status === 'active' && v.quotaPlan !== 'free' && typeof v.expiresAt === 'string'
    && Number.isFinite(Date.parse(v.expiresAt)) && Date.parse(v.expiresAt) > Date.now()
    && (v.billingCycle === 'monthly' || v.billingCycle === 'annual');
}
export function expectedLimit(plan: QuotaPlan, feature: CreditType): number | null {
  return plan === 'legacy' && feature !== 'study_plans_generated' ? null
    : plan === 'sandbox' ? SANDBOX_LIMITS[feature] : DAILY_LIMITS[feature];
}
export function isQuotaDecision(value: unknown, feature: CreditType, reserve: boolean): value is QuotaDecision {
  if (!isEntitlement(value)) return false;
  const v = value as QuotaDecision;
  if (typeof v.allowed !== 'boolean' || !Number.isSafeInteger(v.used) || v.used < 0
    || typeof v.resetAt !== 'string' || !Number.isFinite(Date.parse(v.resetAt))
    || Date.parse(v.resetAt) <= Date.now() || v.limit !== expectedLimit(v.quotaPlan, feature)) return false;
  if (v.limit === null) return v.allowed && v.used === 0 && v.remaining === null;
  return Number.isSafeInteger(v.remaining) && v.remaining === Math.max(0, v.limit - v.used)
    && (v.allowed ? (reserve ? v.used > 0 && v.used <= v.limit : v.used < v.limit) : v.used >= v.limit);
}
export const QUOTA_UNAVAILABLE = 'Could not verify usage allowance. Try again later.';

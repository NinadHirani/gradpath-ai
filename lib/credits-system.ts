import { featureQuota } from './feature-quota';
import { QUOTA_UNAVAILABLE, type CreditType } from './quota-policy';
export { DAILY_LIMITS, SANDBOX_LIMITS, type CreditType } from './quota-policy';

/** Compatibility read; only server feature routes may reserve an attempt. */
export async function checkCredit(userId: string, creditType: CreditType) {
  const result = await featureQuota(userId, creditType, false);
  if (!result.ok) return { canUse: false, used: 0, remaining: 0, limit: 0, reason: QUOTA_UNAVAILABLE };
  const { allowed, used, remaining, limit } = result.decision;
  return { canUse: allowed, used, remaining, limit, reason: allowed ? undefined : 'Daily attempt limit reached' };
}

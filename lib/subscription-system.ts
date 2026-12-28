import { featureQuota, readEntitlement } from './feature-quota';
import { QUOTA_UNAVAILABLE, type CreditType, type Entitlement } from './quota-policy';
export type { SubscriptionTier } from './quota-policy';
export type UserSubscription = Entitlement;

/** The payment ledger, not a client-editable profile projection, determines access. */
export async function getUserSubscription(userId: string): Promise<UserSubscription> {
  return await readEntitlement(userId) ?? { tier: 'free', status: 'active', quotaPlan: 'free' };
}
export async function hasUnlimitedAccess(userId: string): Promise<boolean> {
  return (await readEntitlement(userId))?.quotaPlan === 'legacy';
}
export async function canUseFeature(userId: string, featureType: CreditType) {
  const result = await featureQuota(userId, featureType, false);
  if (!result.ok) return { allowed: false, tier: 'free', reason: QUOTA_UNAVAILABLE };
  return { allowed: result.decision.allowed, tier: result.decision.tier,
    reason: result.decision.allowed ? undefined : 'Daily attempt limit reached' };
}
export async function getSubscriptionStatus(userId: string) {
  const subscription = await getUserSubscription(userId);
  if (subscription.tier === 'free') return { isActive: false, tier: 'free' };
  const daysUntilExpiry = Math.max(0, Math.ceil((Date.parse(subscription.expiresAt ?? '') - Date.now()) / 86400000));
  return { isActive: daysUntilExpiry > 0, tier: subscription.tier, daysUntilExpiry, renewalDate: subscription.expiresAt };
}

import { supabase, supabaseAdmin } from './supabase';
import { checkCredit, CreditType } from './credits-system';

const getDbClient = () => supabaseAdmin || supabase;

export type SubscriptionTier = 'free' | 'premium' | 'pro';

export interface UserSubscription {
  tier: SubscriptionTier;
  status: 'active' | 'cancelled' | 'expired';
  expiresAt?: string;
  billingCycle?: 'monthly' | 'annual';
}

/**
 * Get user's current subscription tier from profile
 */
export async function getUserSubscription(userId: string): Promise<UserSubscription> {
  const db = getDbClient();
  try {
    // Fetch user profile
    const { data: profile, error: profileError } = await db
      .from('user_profiles')
      .select('subscription_tier')
      .eq('user_id', userId)
      .single();

    if (profileError) {
      console.warn('[Subscription] Failed to fetch profile, defaulting to free tier:', profileError);
      return { tier: 'free', status: 'active' };
    }

    if (!profile) {
      return { tier: 'free', status: 'active' };
    }

    // If free tier, return immediately
    if (profile.subscription_tier === 'free') {
      return { tier: 'free', status: 'active' };
    }

    // Check if active paid subscription exists
    const { data: subscription, error: subError } = await db
      .from('subscriptions')
      .select('status, expires_at, billing_cycle')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('expires_at', { ascending: false })
      .limit(1)
      .single();

    if (subError && subError.code === 'PGRST116') {
      // No active subscription found - reset to free
      await db
        .from('user_profiles')
        .update({ subscription_tier: 'free' })
        .eq('user_id', userId);

      return { tier: 'free', status: 'expired' };
    }

    if (subError) {
      console.warn('[Subscription] Failed to fetch subscription:', subError);
      return { tier: profile.subscription_tier, status: 'active' };
    }

    // Check if subscription has expired
    if (subscription && new Date(subscription.expires_at) < new Date()) {
      await db
        .from('user_profiles')
        .update({ subscription_tier: 'free' })
        .eq('user_id', userId);

      return { tier: 'free', status: 'expired' };
    }

    return {
      tier: (profile.subscription_tier || 'free') as SubscriptionTier,
      status: subscription?.status || 'active',
      expiresAt: subscription?.expires_at,
      billingCycle: subscription?.billing_cycle,
    };
  } catch (error) {
    console.warn('[Subscription] Unexpected error in getUserSubscription:', error);
    return { tier: 'free', status: 'active' };
  }
}

/**
 * Check if user has unlimited access (premium or pro tier)
 */
export async function hasUnlimitedAccess(userId: string): Promise<boolean> {
  const subscription = await getUserSubscription(userId);
  return subscription.tier === 'premium' || subscription.tier === 'pro';
}

/**
 * Check if user can perform feature (respects tier + credits)
 * Returns: allowed boolean, reason if not allowed, and current tier
 */
export async function canUseFeature(
  userId: string,
  featureType: CreditType
): Promise<{
  allowed: boolean;
  reason?: string;
  tier: SubscriptionTier;
}> {
  const subscription = await getUserSubscription(userId);

  // Premium/pro always allowed (unlimited)
  if (subscription.tier !== 'free') {
    return { allowed: true, tier: subscription.tier };
  }

  // Free tier: check credits
  const { canUse, reason } = await checkCredit(userId, featureType);

  return {
    allowed: canUse,
    reason,
    tier: 'free',
  };
}

/**
 * Get subscription status for UI display
 */
export async function getSubscriptionStatus(userId: string): Promise<{
  isActive: boolean;
  tier: SubscriptionTier;
  daysUntilExpiry?: number;
  renewalDate?: string;
}> {
  const subscription = await getUserSubscription(userId);

  if (subscription.tier === 'free') {
    return {
      isActive: false,
      tier: 'free',
    };
  }

  if (subscription.expiresAt) {
    const expiryDate = new Date(subscription.expiresAt);
    const today = new Date();
    const daysUntilExpiry = Math.ceil(
      (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      isActive: daysUntilExpiry > 0,
      tier: subscription.tier,
      daysUntilExpiry: Math.max(0, daysUntilExpiry),
      renewalDate: subscription.expiresAt,
    };
  }

  return {
    isActive: true,
    tier: subscription.tier,
  };
}

/**
 * Update subscription tier in profile (called after payment success)
 */
export async function updateSubscriptionTier(
  userId: string,
  tier: SubscriptionTier
): Promise<boolean> {
  const db = getDbClient();
  try {
    const { error } = await db
      .from('user_profiles')
      .update({ subscription_tier: tier })
      .eq('user_id', userId);

    if (error) {
      console.error('[Subscription] Failed to update tier:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Subscription] Unexpected error in updateSubscriptionTier:', error);
    return false;
  }
}




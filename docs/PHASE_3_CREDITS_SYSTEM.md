# Phase 3: Credits System Implementation

**Component**: Daily credit tracking + paywall enforcement  
**Files**: `lib/credits-system.ts`, `lib/subscription-system.ts`, `app/api/credits/*`  
**Status**: Ready to implement

---

## Daily Credit Limits

All free-tier users get these daily limits (reset at midnight UTC):

```typescript
const DAILY_LIMITS = {
  chat_messages: 5,
  documents_uploaded: 2,
  roadmaps_generated: 1,
  // SRS reviews: UNLIMITED (engagement driver)
};
```

### How Credits Work

1. **User makes request** (e.g., sends chat message)
2. **Frontend calls** `POST /api/credits/check` with `{ userId, featureType: 'chat' }`
3. **API checks**:
   - Is user premium/pro? → Allow (unlimited)
   - Is user free? → Check `user_credits` table for today
   - Today's `chat_messages_used < 5`? → Allow
   - Else → Return 402 Forbidden with paywall message
4. **On success**, request processes
5. **On completion**, frontend calls `POST /api/credits/use` to deduct 1 credit
6. **At midnight UTC**, cron or next login resets credits

---

## Core Files

### 1. `lib/credits-system.ts`

```typescript
import { supabaseClient } from './supabase';

export const DAILY_LIMITS = {
  chat_messages: 5,
  documents_uploaded: 2,
  roadmaps_generated: 1,
};

export type CreditType = keyof typeof DAILY_LIMITS;

interface DailyCredits {
  chat_messages_used: number;
  documents_uploaded: number;
  roadmaps_generated: number;
}

/**
 * Get today's credit usage for a user
 */
export async function getUserCredits(userId: string): Promise<DailyCredits> {
  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabaseClient
    .from('user_credits')
    .select('*')
    .eq('user_id', userId)
    .eq('date', today)
    .single();

  if (error) {
    // First time today: create row
    const { data: newRow } = await supabaseClient
      .from('user_credits')
      .insert({
        user_id: userId,
        date: today,
        chat_messages_used: 0,
        documents_uploaded: 0,
        roadmaps_generated: 0,
      })
      .select()
      .single();
    
    return newRow;
  }

  return data;
}

/**
 * Check if user can perform action + return remaining credits
 */
export async function checkCredit(
  userId: string,
  creditType: CreditType
): Promise<{
  canUse: boolean;
  remaining: number;
  limit: number;
  reason?: string;
}> {
  const credits = await getUserCredits(userId);
  const used = credits[`${creditType}_used`];
  const limit = DAILY_LIMITS[creditType];
  const remaining = limit - used;

  return {
    canUse: remaining > 0,
    remaining: Math.max(0, remaining),
    limit,
    reason: remaining <= 0 ? `Daily limit of ${limit} reached. Upgrade to Premium for unlimited access.` : undefined,
  };
}

/**
 * Deduct 1 credit (call after successful feature use)
 */
export async function deductCredit(
  userId: string,
  creditType: CreditType
): Promise<boolean> {
  const today = new Date().toISOString().split('T')[0];

  const { error } = await supabaseClient.rpc('deduct_credit', {
    user_id: userId,
    credit_type: creditType,
    date: today,
  });

  if (error) {
    console.error('Failed to deduct credit:', error);
    return false;
  }

  return true;
}

/**
 * Refund a credit (if request failed)
 */
export async function refundCredit(
  userId: string,
  creditType: CreditType
): Promise<boolean> {
  const today = new Date().toISOString().split('T')[0];

  const { error } = await supabaseClient.rpc('refund_credit', {
    user_id: userId,
    credit_type: creditType,
    date: today,
  });

  if (error) {
    console.error('Failed to refund credit:', error);
    return false;
  }

  return true;
}
```

### 2. `lib/subscription-system.ts`

```typescript
import { supabaseClient } from './supabase';

export type SubscriptionTier = 'free' | 'premium' | 'pro';

interface UserSubscription {
  tier: SubscriptionTier;
  status: 'active' | 'cancelled' | 'expired';
  expiresAt?: string;
}

/**
 * Get user's current subscription tier
 */
export async function getUserSubscription(userId: string): Promise<UserSubscription> {
  const { data: profile } = await supabaseClient
    .from('user_profiles')
    .select('subscription_tier')
    .eq('user_id', userId)
    .single();

  if (!profile) return { tier: 'free', status: 'active' };

  // Check if active paid subscription
  if (profile.subscription_tier === 'free') {
    return { tier: 'free', status: 'active' };
  }

  const { data: subscription } = await supabaseClient
    .from('subscriptions')
    .select('status, expires_at')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('expires_at', { ascending: false })
    .limit(1)
    .single();

  if (!subscription) {
    // Subscription expired or cancelled
    // Reset tier to free
    await supabaseClient
      .from('user_profiles')
      .update({ subscription_tier: 'free' })
      .eq('user_id', userId);

    return { tier: 'free', status: 'expired' };
  }

  return {
    tier: profile.subscription_tier,
    status: subscription.status as 'active' | 'cancelled' | 'expired',
    expiresAt: subscription.expires_at,
  };
}

/**
 * Check if user has unlimited access (premium or pro tier)
 */
export async function hasUnlimitedAccess(userId: string): Promise<boolean> {
  const subscription = await getUserSubscription(userId);
  return subscription.tier === 'premium' || subscription.tier === 'pro';
}

/**
 * Check if user can perform feature (respecting tier + credits)
 */
export async function canUseFeature(
  userId: string,
  featureType: string
): Promise<{
  allowed: boolean;
  reason?: string;
  tier: SubscriptionTier;
}> {
  const subscription = await getUserSubscription(userId);

  // Premium/pro always allowed
  if (subscription.tier !== 'free') {
    return { allowed: true, tier: subscription.tier };
  }

  // Free tier: check credits
  const { canUse, reason } = await checkCredit(userId, featureType as any);

  return {
    allowed: canUse,
    reason,
    tier: 'free',
  };
}
```

### 3. API Route: `app/api/credits/check` (POST)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getUserCookie } from '@/lib/request-auth';
import { canUseFeature } from '@/lib/subscription-system';

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserCookie();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { featureType } = await req.json();
    // featureType: 'chat' | 'document' | 'roadmap'

    const result = await canUseFeature(userId, featureType);

    if (!result.allowed) {
      return NextResponse.json(
        {
          allowed: false,
          reason: result.reason,
          tier: result.tier,
        },
        { status: 402 } // Payment Required
      );
    }

    return NextResponse.json({
      allowed: true,
      tier: result.tier,
    });
  } catch (error) {
    console.error('/api/credits/check error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
```

### 4. API Route: `app/api/credits/use` (POST)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getUserCookie } from '@/lib/request-auth';
import { deductCredit, refundCredit } from '@/lib/credits-system';

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserCookie();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { featureType, action } = await req.json();
    // action: 'deduct' | 'refund'

    if (action === 'deduct') {
      const success = await deductCredit(userId, featureType);
      return NextResponse.json({ success });
    }

    if (action === 'refund') {
      const success = await refundCredit(userId, featureType);
      return NextResponse.json({ success });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('/api/credits/use error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
```

---

## Paywall Component

### `app/components/CreditPaywall.tsx`

```typescript
import React from 'react';
import Link from 'next/link';

interface CreditPaywallProps {
  reason?: string;
  featureType: 'chat' | 'document' | 'roadmap';
  onClose?: () => void;
}

export function CreditPaywall({
  reason,
  featureType,
  onClose,
}: CreditPaywallProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md">
        <h2 className="text-2xl font-bold mb-4">Daily Limit Reached</h2>
        <p className="text-gray-600 mb-6">
          {reason || `You've used your daily limit for ${featureType}s. Upgrade to Premium for unlimited access.`}
        </p>
        
        <div className="space-y-3">
          <Link href="/pricing">
            <button className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700">
              Upgrade to Premium
            </button>
          </Link>
          <button
            onClick={onClose}
            className="w-full bg-gray-200 text-gray-800 py-2 rounded-lg hover:bg-gray-300"
          >
            Close
          </button>
        </div>

        <p className="text-sm text-gray-500 mt-6 text-center">
          Premium: ₹99/month for unlimited everything
        </p>
      </div>
    </div>
  );
}
```

---

## Integration with `/api/chat`

Update `app/api/chat/route.ts`:

```typescript
import { checkCredit, deductCredit } from '@/lib/credits-system';
import { hasUnlimitedAccess } from '@/lib/subscription-system';

export async function POST(req: NextRequest) {
  const userId = await getUserCookie();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Check if can use chat
  const isUnlimited = await hasUnlimitedAccess(userId);
  if (!isUnlimited) {
    const { canUse, remaining } = await checkCredit(userId, 'chat_messages');
    if (!canUse) {
      return NextResponse.json(
        { error: 'Daily limit reached', remaining },
        { status: 402 } // Payment Required
      );
    }
  }

  // ... existing chat logic ...

  // On successful completion
  if (!isUnlimited) {
    await deductCredit(userId, 'chat_messages');
  }

  // Return response
  return NextResponse.json({ /* response */ });
}
```

---

## SQL Helper Functions

Add to `docs/SUPABASE_MIGRATION_PHASE_3.sql`:

```sql
-- Deduct a credit
CREATE OR REPLACE FUNCTION deduct_credit(
  user_id UUID,
  credit_type TEXT,
  date DATE
)
RETURNS void AS $$
BEGIN
  UPDATE user_credits
  SET 
    chat_messages_used = CASE WHEN credit_type = 'chat_messages' THEN chat_messages_used + 1 ELSE chat_messages_used END,
    documents_uploaded = CASE WHEN credit_type = 'documents_uploaded' THEN documents_uploaded + 1 ELSE documents_uploaded END,
    roadmaps_generated = CASE WHEN credit_type = 'roadmaps_generated' THEN roadmaps_generated + 1 ELSE roadmaps_generated END
  WHERE user_credits.user_id = deduct_credit.user_id
    AND user_credits.date = deduct_credit.date;
END;
$$ LANGUAGE plpgsql;

-- Refund a credit
CREATE OR REPLACE FUNCTION refund_credit(
  user_id UUID,
  credit_type TEXT,
  date DATE
)
RETURNS void AS $$
BEGIN
  UPDATE user_credits
  SET 
    chat_messages_used = CASE WHEN credit_type = 'chat_messages' THEN GREATEST(0, chat_messages_used - 1) ELSE chat_messages_used END,
    documents_uploaded = CASE WHEN credit_type = 'documents_uploaded' THEN GREATEST(0, documents_uploaded - 1) ELSE documents_uploaded END,
    roadmaps_generated = CASE WHEN credit_type = 'roadmaps_generated' THEN GREATEST(0, roadmaps_generated - 1) ELSE roadmaps_generated END
  WHERE user_credits.user_id = refund_credit.user_id
    AND user_credits.date = refund_credit.date;
END;
$$ LANGUAGE plpgsql;
```

---

## Testing Credits System

### Test 1: Free tier limit
1. Sign up as free student
2. Make 5 chat requests → all succeed
3. 6th request → blocked with 402 status
4. Verify `user_credits` table shows `chat_messages_used: 5`

### Test 2: Premium unlimited
1. Subscribe to premium
2. Make 10+ chat requests → all succeed
3. Verify tier is 'premium' in `profiles` table

### Test 3: Credit reset
1. Manually set `date` to yesterday in `user_credits`
2. Next day: make request
3. Should create new row with `used: 0` for today
4. All 5 credits available again

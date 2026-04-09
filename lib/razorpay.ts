/**
 * Razorpay Integration Library
 * Handles subscription creation and payment processing
 */

interface RazorpayConfig {
  keyId: string;
  keySecret: string;
}

const razorpayConfig: RazorpayConfig = {
  keyId: process.env.RAZORPAY_KEY_ID || '',
  keySecret: process.env.RAZORPAY_KEY_SECRET || '',
};

/**
 * Create Razorpay subscription for student premium
 * @param customerId Customer ID (will create if not exists)
 * @param planId Razorpay plan ID (recurring plan)
 * @param quantity Number of subscriptions
 * @returns Subscription ID and details
 */
export async function createRazorpaySubscription(
  customerId: string,
  planId: string,
  quantity: number = 1
): Promise<{
  subscriptionId: string;
  status: string;
  first_payment_amount: number;
  period_start: number;
  period_end: number;
}> {
  if (!razorpayConfig.keyId || !razorpayConfig.keySecret) {
    throw new Error('Razorpay API credentials not configured');
  }

  const auth = Buffer.from(`${razorpayConfig.keyId}:${razorpayConfig.keySecret}`).toString('base64');

  try {
    const response = await fetch('https://api.razorpay.com/v1/subscriptions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        plan_id: planId,
        customer_notify: 1,
        quantity,
        total_count: 120, // 10 years of monthly payments
        addons: [],
        notes: {},
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Razorpay API error: ${error.error?.description || 'Unknown error'}`);
    }

    const subscription = await response.json();

    return {
      subscriptionId: subscription.id,
      status: subscription.status,
      first_payment_amount: subscription.first_payment_amount,
      period_start: subscription.period_start,
      period_end: subscription.period_end,
    };
  } catch (error) {
    console.error('[Razorpay] Subscription creation error:', error);
    throw error;
  }
}

/**
 * Create a Razorpay plan (recurring)
 * @param period 'monthly' or 'annual'
 * @param interval Billing interval
 * @param price_amo Price in paise (e.g., 9900 for ₹99)
 * @returns Plan ID
 */
export async function createRazorpayPlan(
  period: 'monthly' | 'annual',
  priceInPaise: number
): Promise<string> {
  if (!razorpayConfig.keyId || !razorpayConfig.keySecret) {
    throw new Error('Razorpay API credentials not configured');
  }

  const auth = Buffer.from(`${razorpayConfig.keyId}:${razorpayConfig.keySecret}`).toString('base64');

  const planConfig = {
    period: period === 'monthly' ? 'monthly' : 'yearly',
    interval: 1,
    period_count: 12, // Allow 12 renewals
    customer_notify: 1,
    notes: {
      plan_type: period,
    },
  };

  try {
    const response = await fetch('https://api.razorpay.com/v1/plans', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        interval: planConfig.interval,
        period: planConfig.period,
        item: {
          active: true,
          description: `GTU AI Companion - ${period === 'monthly' ? 'Monthly' : 'Annual'} Premium`,
          amount: priceInPaise,
          currency: 'INR',
        },
        ...planConfig,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Razorpay API error: ${error.error?.description || 'Unknown error'}`);
    }

    const plan = await response.json();
    return plan.id;
  } catch (error) {
    console.error('[Razorpay] Plan creation error:', error);
    throw error;
  }
}

/**
 * Verify Razorpay webhook signature
 */
export function verifyWebhookSignature(
  body: string,
  signature: string
): boolean {
  if (!razorpayConfig.keySecret) {
    throw new Error('Razorpay API secret not configured');
  }

  const crypto = require('crypto');
  const hash = crypto.createHmac('sha256', razorpayConfig.keySecret).update(body).digest('hex');
  return hash === signature;
}

/**
 * Cancel a subscription
 */
export async function cancelRazorpaySubscription(subscriptionId: string): Promise<boolean> {
  if (!razorpayConfig.keyId || !razorpayConfig.keySecret) {
    throw new Error('Razorpay API credentials not configured');
  }

  const auth = Buffer.from(`${razorpayConfig.keyId}:${razorpayConfig.keySecret}`).toString('base64');

  try {
    const response = await fetch(`https://api.razorpay.com/v1/subscriptions/${subscriptionId}/cancel`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Razorpay API error: ${error.error?.description || 'Unknown error'}`);
    }

    return true;
  } catch (error) {
    console.error('[Razorpay] Cancellation error:', error);
    return false;
  }
}

export const RAZORPAY_PLANS = {
  PREMIUM_MONTHLY: process.env.RAZORPAY_PLAN_PREMIUM_MONTHLY || 'plan_premium_monthly',
  PREMIUM_ANNUAL: process.env.RAZORPAY_PLAN_PREMIUM_ANNUAL || 'plan_premium_annual',
};

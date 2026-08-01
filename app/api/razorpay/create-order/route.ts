import { NextRequest, NextResponse } from 'next/server';
// import { resolveRequestUserId } from '@/lib/request-auth';
// import { supabaseAdmin } from '@/lib/supabase';
// import { createRazorpaySubscription, RAZORPAY_PLANS } from '@/lib/razorpay';

/**
 * Razorpay payments are not yet production-ready.
 * This route returns 503 until payment integration is fully tested.
 * To re-enable: uncomment the imports above and the original handler below.
 */
export async function POST(req: NextRequest) {
  return NextResponse.json(
    { error: 'Payments coming soon. Stay tuned!' },
    { status: 503 }
  );
}

/*
// ── Original handler (re-enable when Razorpay is ready) ──────────────────────
export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const { plan_id } = await req.json();

    if (!['premium_monthly', 'premium_annual'].includes(plan_id)) {
      return NextResponse.json(
        { error: 'Invalid plan_id' },
        { status: 400 }
      );
    }

    const { data: profile, error: profileError } = await supabaseAdmin!
      .from('user_profiles')
      .select('email')
      .eq('user_id', auth.userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      );
    }

    const razorpayPlanId = plan_id === 'premium_monthly'
      ? RAZORPAY_PLANS.PREMIUM_MONTHLY
      : RAZORPAY_PLANS.PREMIUM_ANNUAL;

    const razorpaySubscription = await createRazorpaySubscription(
      auth.userId,
      razorpayPlanId,
      1
    );

    const expiresAt = new Date();
    if (plan_id === 'premium_monthly') {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    } else {
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    }

    const { data: subscription, error: insertError } = await supabaseAdmin!
      .from('subscriptions')
      .insert({
        user_id: auth.userId,
        tier: 'premium',
        status: 'active',
        billing_cycle: plan_id === 'premium_monthly' ? 'monthly' : 'annual',
        started_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        razorpay_subscription_id: razorpaySubscription.subscriptionId,
      })
      .select()
      .single();

    if (insertError) {
      console.error('[/api/razorpay/create-order] Insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to create subscription record' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        subscription_id: razorpaySubscription.subscriptionId,
        subscription_db_id: subscription.id,
        first_payment_amount: razorpaySubscription.first_payment_amount,
        plan_id,
        status: razorpaySubscription.status,
        key_id: process.env.RAZORPAY_KEY_ID,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[/api/razorpay/create-order] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
*/


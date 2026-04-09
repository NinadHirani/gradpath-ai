import { NextRequest, NextResponse } from 'next/server';
import { getUserCookie } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';
import { createRazorpaySubscription, RAZORPAY_PLANS } from '@/lib/razorpay';

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserCookie();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { plan_id } = await req.json();
    // plan_id: 'premium_monthly' | 'premium_annual'

    if (!['premium_monthly', 'premium_annual'].includes(plan_id)) {
      return NextResponse.json(
        { error: 'Invalid plan_id' },
        { status: 400 }
      );
    }

    // Fetch user profile to get email
    const { data: profile, error: profileError } = await supabaseAdmin!
      .from('profiles')
      .select('email')
      .eq('user_id', userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      );
    }

    // Create Razorpay subscription
    const razorpayPlanId = plan_id === 'premium_monthly'
      ? RAZORPAY_PLANS.PREMIUM_MONTHLY
      : RAZORPAY_PLANS.PREMIUM_ANNUAL;

    const razorpaySubscription = await createRazorpaySubscription(
      userId,
      razorpayPlanId,
      1
    );

    // Store subscription record in database
    const expiresAt = new Date();
    if (plan_id === 'premium_monthly') {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    } else {
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    }

    const { data: subscription, error: insertError } = await supabaseAdmin!
      .from('subscriptions')
      .insert({
        user_id: userId,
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

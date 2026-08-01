import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

// Standardized pricing for one-time passes
const PRICING = {
  premium_monthly: 9900, // INR 99.00
  premium_annual: 99900, // INR 999.00
};

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const { plan_id } = await req.json();

    const { data: profile } = await supabaseAdmin!
      .from('user_profiles')
      .select('subscription_tier')
      .eq('user_id', auth.userId)
      .single();

    if (profile?.subscription_tier === 'pro') {
      return NextResponse.json(
        { error: 'You are already a Pro member.' },
        { status: 400 }
      );
    }

    if (!['premium_monthly', 'premium_annual'].includes(plan_id)) {
      return NextResponse.json(
        { error: 'Invalid plan_id' },
        { status: 400 }
      );
    }

    const amount = PRICING[plan_id as keyof typeof PRICING];

    // Initialize Razorpay
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID || '',
      key_secret: process.env.RAZORPAY_KEY_SECRET || '',
    });

    // Create an order
    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: `receipt_${auth.userId}_${Date.now()}`,
      notes: {
        userId: auth.userId,
        planId: plan_id,
      },
    });

    if (!order || !order.id) {
      throw new Error('Failed to create Razorpay order');
    }

    // Insert pending payment into DB
    const { error: insertError } = await supabaseAdmin!
      .from('payments')
      .insert({
        user_id: auth.userId,
        razorpay_order_id: order.id,
        amount: amount / 100, // Store in rupees
        currency: 'INR',
        status: 'created',
        tier_purchased: plan_id,
      });

    if (insertError) {
      console.error('[/api/razorpay/create-order] Insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to create payment record' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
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

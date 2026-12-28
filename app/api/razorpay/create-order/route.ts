import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import Razorpay from 'razorpay';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';
import { getPurchasableOffer, isTestCheckoutEnabled, makeOrderReceipt } from '@/lib/payment-catalog';
import { createRateLimiter } from '@/lib/rate-limiter';

const limiter = createRateLimiter({ maxRequests: 3, windowMs: 60_000 });

export async function POST(req: NextRequest) {
  try {
    // Live checkout is blocked until entitlement, refund and reconciliation tests pass.
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!process.env.GRADPATH_TEST_RAZORPAY_ACCOUNT_ID || !isTestCheckoutEnabled({
      mode: process.env.GRADPATH_CHECKOUT_MODE,
      keyId,
      keySecret,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
      databaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      stagingDatabaseUrl: process.env.GRADPATH_TEST_SUPABASE_URL,
    }) || !keyId || !keySecret || !supabaseAdmin) {
      return NextResponse.json({ error: 'Checkout is not available.' }, { status: 503 });
    }
    const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
    if (!auth.ok) return auth.response;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }
    const offer = getPurchasableOffer(
      body && typeof body === 'object' && 'plan_id' in body ? body.plan_id : undefined
    );
    if (!offer) {
      return NextResponse.json({ error: 'Plan is not available for purchase.' }, { status: 400 });
    }
    const rate = limiter.check(auth.userId);
    if (!rate.allowed) {
      return NextResponse.json({ error: 'Too many checkout attempts. Try again later.' }, {
        status: 429, headers: { 'Retry-After': String(rate.retryAfterSecs) },
      });
    }
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('user_profiles')
      .select('subscription_tier')
      .eq('user_id', auth.userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Could not verify your account.' }, { status: 409 });
    }
    // Profiles can retain an expired tier. Dated subscription rows determine whether a new pass is allowed.
    const { data: active, error: activeError } = await supabaseAdmin.from('subscriptions')
      .select('id').eq('user_id', auth.userId).eq('status', 'active')
      .gt('expires_at', new Date().toISOString()).limit(1).maybeSingle();
    if (activeError) return NextResponse.json({ error: 'Could not verify current access.' }, { status: 503 });
    if (active) return NextResponse.json({ error: 'You already have paid access.' }, { status: 409 });
    // Repeat clicks reuse a pending test order. A database uniqueness constraint also
    // prevents concurrent requests from returning two independently payable orders.
    const { data: pending, error: pendingError } = await supabaseAdmin.from('payments')
      .select('razorpay_order_id, amount, currency')
      .eq('user_id', auth.userId).eq('status', 'created').eq('tier_purchased', offer.id)
      .contains('metadata', { mode: 'test', offer_version: offer.version }).maybeSingle();
    if (pendingError) return NextResponse.json({ error: 'Could not verify pending purchase.' }, { status: 503 });
    if (pending) {
      if (Number(pending.amount) !== offer.amountPaise / 100 || pending.currency !== offer.currency || !pending.razorpay_order_id) {
        return NextResponse.json({ error: 'Pending purchase needs reconciliation.' }, { status: 409 });
      }
      return NextResponse.json({ orderId: pending.razorpay_order_id, amount: offer.amountPaise, currency: offer.currency, keyId });
    }
    // Reserve first, under an account lock. If the provider or persistence times out,
    // keep the reservation for reconciliation rather than create another provider order.
    const receipt = makeOrderReceipt(randomUUID());
    const { data: reservationId, error: reservationError } = await supabaseAdmin.rpc('gradpath_reserve_test_order', {
      p_user_id: auth.userId, p_receipt: receipt,
    });
    if (reservationError || typeof reservationId !== 'string') {
      return NextResponse.json({ error: 'Could not reserve purchase. Check pending purchases before trying again.' }, { status: 409 });
    }
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const order = await razorpay.orders.create({
      amount: offer.amountPaise,
      currency: offer.currency,
      receipt,
      notes: { userId: auth.userId, planId: offer.id, offerVersion: String(offer.version) },
    });
    if (!order?.id || Number(order.amount) !== offer.amountPaise || order.currency !== offer.currency || order.receipt !== receipt) {
      throw new Error('Unexpected provider order');
    }
    const { data: saved, error: insertError } = await supabaseAdmin.from('payments')
      .update({ razorpay_order_id: order.id })
      .eq('id', reservationId).eq('user_id', auth.userId).eq('status', 'created')
      .is('razorpay_order_id', null).select('id').single();
    if (insertError || !saved) {
      console.error('[/api/razorpay/create-order] Could not persist order');
      return NextResponse.json({ error: 'Order needs reconciliation. Do not start another payment.' }, { status: 500 });
    }
    return NextResponse.json({
      orderId: order.id, amount: offer.amountPaise, currency: offer.currency, keyId,
    }, { status: 201 });
  } catch {
    console.error('[/api/razorpay/create-order] Order creation failed');
    return NextResponse.json({ error: 'Could not create order.' }, { status: 500 });
  }
}

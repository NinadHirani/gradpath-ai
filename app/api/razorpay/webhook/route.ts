import { NextRequest, NextResponse } from 'next/server';
// import { supabaseAdmin } from '@/lib/supabase';
// import { verifyWebhookSignature } from '@/lib/razorpay';
// import { updateSubscriptionTier } from '@/lib/subscription-system';

/**
 * Razorpay webhook is not yet production-ready.
 * Returns 503 until payment integration is fully tested.
 */
export async function POST(req: NextRequest) {
  return NextResponse.json(
    { error: 'Payments coming soon. Stay tuned!' },
    { status: 503 }
  );
}

/*
// ── Original webhook handler (re-enable when Razorpay is ready) ──────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get('x-razorpay-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      );
    }

    const isValidSignature = verifyWebhookSignature(body, signature);
    if (!isValidSignature) {
      console.error('[Razorpay Webhook] Invalid signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    const event = JSON.parse(body);
    const eventType = event.event;
    const subscription = event.payload.subscription.entity;

    console.log(`[Razorpay Webhook] Event: ${eventType}, Subscription: ${subscription.id}`);

    if (eventType === 'subscription.activated') {
      const { data: userData, error: userError } = await supabaseAdmin!
        .from('subscriptions')
        .select('user_id')
        .eq('razorpay_subscription_id', subscription.id)
        .single();

      if (!userError && userData) {
        const { error: updateError } = await supabaseAdmin!
          .from('subscriptions')
          .update({
            status: 'active',
            expires_at: new Date(subscription.current_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('razorpay_subscription_id', subscription.id);

        if (updateError) {
          console.error('[Razorpay Webhook] Update error:', updateError);
          return NextResponse.json({ success: false }, { status: 500 });
        }

        await updateSubscriptionTier(userData.user_id, 'premium');
      }
    } else if (eventType === 'subscription.halted' || eventType === 'subscription.cancelled') {
      const { error } = await supabaseAdmin!
        .from('subscriptions')
        .update({
          status: eventType === 'subscription.cancelled' ? 'cancelled' : 'active',
          updated_at: new Date().toISOString(),
        })
        .eq('razorpay_subscription_id', subscription.id);

      if (error) {
        console.error('[Razorpay Webhook] Update error:', error);
        return NextResponse.json({ success: false }, { status: 500 });
      }
    } else if (eventType === 'subscription.completed') {
      const { error } = await supabaseAdmin!
        .from('subscriptions')
        .update({
          status: 'expired',
          updated_at: new Date().toISOString(),
        })
        .eq('razorpay_subscription_id', subscription.id);

      if (error) {
        console.error('[Razorpay Webhook] Update error:', error);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Razorpay Webhook] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
*/


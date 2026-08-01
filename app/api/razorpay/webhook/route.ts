import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * Verify Razorpay webhook signature
 */
function verifyWebhookSignature(body: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new Error('Razorpay Webhook secret not configured');
  }

  const hash = crypto.createHmac('sha256', secret).update(body).digest('hex');
  return hash === signature;
}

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

    console.log(`[Razorpay Webhook] Event: ${eventType}`);

    if (eventType === 'order.paid' || eventType === 'payment.captured') {
      const paymentEntity = eventType === 'order.paid' 
        ? event.payload.order.entity 
        : event.payload.payment.entity;
      
      const orderId = eventType === 'order.paid' ? paymentEntity.id : paymentEntity.order_id;
      const paymentId = eventType === 'payment.captured' ? paymentEntity.id : undefined;

      // 1. Update the payment record
      const { data: paymentData, error: paymentError } = await supabaseAdmin!
        .from('payments')
        .update({
          status: 'success',
          razorpay_payment_id: paymentId,
          updated_at: new Date().toISOString(),
        })
        .eq('razorpay_order_id', orderId)
        .select()
        .single();

      if (paymentError || !paymentData) {
        console.error('[Razorpay Webhook] Payment update error:', paymentError);
        return NextResponse.json({ success: false }, { status: 500 });
      }

      // 2. Update user profile to 'pro' tier
      const { error: userError } = await supabaseAdmin!
        .from('user_profiles')
        .update({
          subscription_tier: 'pro', // Upgrading to Pro
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', paymentData.user_id);

      if (userError) {
        console.error('[Razorpay Webhook] User update error:', userError);
        return NextResponse.json({ success: false }, { status: 500 });
      }

      console.log(`[Razorpay Webhook] Successfully upgraded user ${paymentData.user_id} to Pro`);
    } else if (eventType === 'payment.failed') {
      const paymentEntity = event.payload.payment.entity;
      const orderId = paymentEntity.order_id;
      
      const { error: paymentError } = await supabaseAdmin!
        .from('payments')
        .update({
          status: 'failed',
          updated_at: new Date().toISOString(),
        })
        .eq('razorpay_order_id', orderId);

      if (paymentError) {
        console.error('[Razorpay Webhook] Payment failed update error:', paymentError);
      } else {
        console.log(`[Razorpay Webhook] Marked payment as failed for order ${orderId}`);
      }
    } else if (eventType === 'refund.processed') {
      const refundEntity = event.payload.refund.entity;
      const paymentId = refundEntity.payment_id;

      // 1. Mark payment as refunded
      const { data: paymentData, error: paymentError } = await supabaseAdmin!
        .from('payments')
        .update({
          status: 'refunded',
          updated_at: new Date().toISOString(),
        })
        .eq('razorpay_payment_id', paymentId)
        .select('user_id')
        .single();

      if (paymentError || !paymentData) {
        console.error('[Razorpay Webhook] Refund payment update error:', paymentError);
        return NextResponse.json({ success: false }, { status: 500 });
      }

      // 2. Downgrade user back to free tier
      const { error: userError } = await supabaseAdmin!
        .from('user_profiles')
        .update({
          subscription_tier: 'free',
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', paymentData.user_id);
        
      if (userError) {
        console.error('[Razorpay Webhook] Refund user downgrade error:', userError);
        return NextResponse.json({ success: false }, { status: 500 });
      }
      
      console.log(`[Razorpay Webhook] Refund processed and user ${paymentData.user_id} downgraded to free`);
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

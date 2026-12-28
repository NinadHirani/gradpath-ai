import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { supabaseAdmin } from '@/lib/supabase';
import { isTestCheckoutEnabled } from '@/lib/payment-catalog';
import { verifyPaymentSignature, parsePaymentEvent, validatePaymentState } from '@/lib/payment-events';

export const runtime = 'nodejs';
export async function POST(req: NextRequest) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const account = process.env.GRADPATH_TEST_RAZORPAY_ACCOUNT_ID;
  if (!keyId || !keySecret || !webhookSecret || !account || !supabaseAdmin || !isTestCheckoutEnabled({
    mode: process.env.GRADPATH_CHECKOUT_MODE, keyId, keySecret, webhookSecret,
    databaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    stagingDatabaseUrl: process.env.GRADPATH_TEST_SUPABASE_URL,
  })) return NextResponse.json({ error: 'Test webhook disabled' }, { status: 503 });
  try {
    // Bound memory even when a request omits Content-Length.
    const stream = req.body?.getReader();
    if (!stream) return NextResponse.json({ error: 'Missing body' }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await stream.read();
      if (done) break;
      length += value.byteLength;
      if (length > 128 * 1024) {
        await stream.cancel();
        return NextResponse.json({ error: 'Body too large' }, { status: 413 });
      }
      chunks.push(value);
    }
    const body = Buffer.concat(chunks);
    if (!verifyPaymentSignature(body, req.headers.get('x-razorpay-signature'), webhookSecret)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }
    let event;
    try {
      event = parsePaymentEvent(JSON.parse(body.toString('utf8')), account, req.headers.get('x-razorpay-event-id'));
    } catch {
      return NextResponse.json({ error: 'Invalid event' }, { status: 400 });
    }
    // Failed/authorized events never create grants or overwrite a capture.
    if (!event) return NextResponse.json({ success: true, ignored: true });
    const provider = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const state = validatePaymentState(await provider.payments.fetch(event.paymentId), event.paymentId);
    const { error } = await supabaseAdmin.rpc('gradpath_apply_test_payment', {
      p_event_id: event.eventId, p_order_id: state.orderId, p_payment_id: state.paymentId,
      p_amount_paise: state.amountPaise, p_refunded_paise: state.refundedPaise,
    });
    if (error) throw new Error('Payment reconciliation failed');
    return NextResponse.json({ success: true });
  } catch {
    // Do not log provider payloads, contact info, or database error contents.
    console.error('[Razorpay webhook] Test payment processing failed');
    return NextResponse.json({ error: 'Reconciliation required' }, { status: 503 });
  }
}

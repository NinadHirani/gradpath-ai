import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';
import { checkoutStatus, isProviderOrderId } from '@/lib/payment-status';
import { isTestCheckoutEnabled, MONTHLY_PASS } from '@/lib/payment-catalog';

const json = (body: object, status = 200) => NextResponse.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function GET(req: NextRequest) {
  try {
    if (!process.env.GRADPATH_TEST_RAZORPAY_ACCOUNT_ID || !isTestCheckoutEnabled({
      mode: process.env.GRADPATH_CHECKOUT_MODE,
      keyId: process.env.RAZORPAY_KEY_ID,
      keySecret: process.env.RAZORPAY_KEY_SECRET,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
      databaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      stagingDatabaseUrl: process.env.GRADPATH_TEST_SUPABASE_URL,
    }) || !supabaseAdmin) return json({ error: 'Checkout is unavailable.' }, 503);
    const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
    if (!auth.ok) return json({ error: 'Authentication required.' }, auth.response.status);
    const orderId = req.nextUrl.searchParams.get('orderId');
    if (!isProviderOrderId(orderId)) return json({ error: 'Order not found.' }, 404);
    const { data: payment, error } = await supabaseAdmin.from('payments')
      .select('id, status')
      .eq('razorpay_order_id', orderId)
      .eq('user_id', auth.userId)
      .eq('tier_purchased', MONTHLY_PASS.id)
      .contains('metadata', { mode: 'test', offer_version: MONTHLY_PASS.version })
      .maybeSingle();
    if (error) return json({ error: 'Order status temporarily unavailable.' }, 503);
    if (!payment) return json({ error: 'Order not found.' }, 404);
    if (payment.status !== 'success') return json({ status: checkoutStatus(payment.status, null) });
    const { data: grant, error: grantError } = await supabaseAdmin.from('gradpath_test_payment_grants')
      .select('subscription_id, refunded_paise').eq('payment_id', payment.id).maybeSingle();
    if (grantError) return json({ error: 'Order status temporarily unavailable.' }, 503);
    if (grant?.refunded_paise === MONTHLY_PASS.amountPaise) return json({ status: 'refunded' });
    if (!grant?.subscription_id) return json({ status: 'pending' });
    const { data: subscription, error: subError } = await supabaseAdmin.from('subscriptions')
      .select('status, expires_at').eq('id', grant.subscription_id).eq('user_id', auth.userId).maybeSingle();
    if (subError) return json({ error: 'Order status temporarily unavailable.' }, 503);
    return json({ status: checkoutStatus(payment.status, subscription) });
  } catch {
    return json({ error: 'Order status temporarily unavailable.' }, 503);
  }
}

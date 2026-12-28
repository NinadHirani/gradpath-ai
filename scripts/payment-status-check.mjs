import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutStatus, isProviderOrderId, waitForCheckoutStatus } from '../lib/payment-status.ts';
const now = Date.parse('2026-12-28T00:00:00Z');
const future = {status:'active',expires_at:'2027-01-27T00:00:00Z'};
test('verified and unexpired grant required, refund and failure take precedence',()=>{
  assert.equal(checkoutStatus('success',future,now),'active');
  assert.equal(checkoutStatus('created',future,now),'pending');
  assert.equal(checkoutStatus('success',null,now),'pending');
  assert.equal(checkoutStatus('success',{...future,expires_at:'bad'},now),'pending');
  assert.equal(checkoutStatus('success',{...future,expires_at:new Date(now).toISOString()},now),'expired');
  assert.equal(checkoutStatus('refunded',future,now),'refunded');
  assert.equal(checkoutStatus('failed',future,now),'failed');
});
test('rejects malformed order identifiers',()=>{
  assert.equal(isProviderOrderId('order_abc123'),true);
  for (const id of ['',null,'../order_abc','pay_abc','order_a?x=1','order_'+ 'x'.repeat(95)]) assert.equal(isProviderOrderId(id),false);
});
test('polls while pending, only confirms server active response',async()=>{
  let n=0;
  const fetcher = async (url, opts) => {
    assert.equal(url,'/api/razorpay/order-status?orderId=order_abc123');
    assert.equal(opts.credentials,'same-origin');
    return Response.json({status:++n===2?'active':'pending'});
  };
  assert.equal(await waitForCheckoutStatus('order_abc123',{fetcher,delay:async()=>{}}),'active');
  assert.equal(n,2);
});
test('network error, unauthorized and unknown response remain pending',async()=>{
  let n=0;
  assert.equal(await waitForCheckoutStatus('order_abc123',{fetcher:async()=>{n++;throw Error('offline')},delay:async()=>{},attempts:2}),'pending');
  assert.equal(n,2);
  assert.equal(await waitForCheckoutStatus('order_abc123',{fetcher:async()=>new Response('',{status:404}),delay:async()=>{}}),'pending');
  assert.equal(await waitForCheckoutStatus('order_abc123',{fetcher:async()=>Response.json({status:'success'}),delay:async()=>{},attempts:1}),'pending');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyPaymentSignature, parsePaymentEvent, validatePaymentState } from '../lib/payment-events.ts';
const body = Buffer.from('{"message":"₹99"}');
const sign = createHmac('sha256','fixture').update(body).digest('hex');
const payment = {id:'pay_12345',order_id:'order_12345',currency:'INR',status:'captured',captured:true,amount:9900,amount_refunded:0};
const event = {account_id:'acc_test',event:'payment.captured',payload:{payment:{entity:payment}}};
test('only raw signed bytes accepted',()=>{
 assert.equal(verifyPaymentSignature(body,sign,'fixture'),true);
 for(const s of [null,'bad','0'.repeat(64)]) assert.equal(verifyPaymentSignature(body,s,'fixture'),false);
 assert.equal(verifyPaymentSignature(Buffer.concat([body,Buffer.from(' ')]),sign,'fixture'),false);
});
test('valid event carries provider payment identity and correct account',()=>{
 assert.deepEqual(parsePaymentEvent(event,'acc_test','evt_1'),{eventId:'evt_1',paymentId:'pay_12345',type:'payment.captured'});
 assert.throws(()=>parsePaymentEvent(event,'acc_other','evt_1'));
 assert.throws(()=>parsePaymentEvent(event,'acc_test',null));
 assert.equal(parsePaymentEvent({...event,event:'payment.failed'},'acc_test','evt_2'),null);
});
test('order.paid checks both payment and order',()=>{
 const paid={...event,event:'order.paid',payload:{...event.payload,order:{entity:{id:payment.order_id}}}};
 assert.equal(parsePaymentEvent(paid,'acc_test','evt_1').paymentId,payment.id);
 paid.payload.order.entity.id='order_other';assert.throws(()=>parsePaymentEvent(paid,'acc_test','evt_1'));
});
test('refund uses payment reference, requires processed state',()=>{
 const refund={account_id:'acc_test',event:'refund.processed',payload:{refund:{entity:{id:'rfnd_12345',payment_id:payment.id,status:'processed'}}}};
 assert.equal(parsePaymentEvent(refund,'acc_test','evt_3').paymentId,payment.id);
 refund.payload.refund.entity.status='pending';assert.throws(()=>parsePaymentEvent(refund,'acc_test','evt_3'));
});
test('authoritative payment rejects wrong amount, currency, ID, status and malformed refund',()=>{
 assert.equal(validatePaymentState(payment,payment.id).refundedPaise,0);
 for(const change of [{amount:99},{currency:'USD'},{id:'pay_wrong'},{status:'authorized'},{captured:false},{order_id:null},{amount_refunded:9901},{amount_refunded:-1},{amount_refunded:'10'},{status:'refunded'}]) assert.throws(()=>validatePaymentState({...payment,...change},payment.id));
 assert.equal(validatePaymentState({...payment,amount_refunded:99},payment.id).refundedPaise,99);
 assert.equal(validatePaymentState({...payment,status:'refunded',amount_refunded:9900},payment.id).refundedPaise,9900);
});

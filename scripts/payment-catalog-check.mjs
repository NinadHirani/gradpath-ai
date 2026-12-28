import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { MONTHLY_PASS, formatOfferPrice, getPurchasableOffer, isTestCheckoutEnabled, makeOrderReceipt } from '../lib/payment-catalog.ts';

test('monthly pass has one canonical price, currency, and duration', () => {
  assert.equal(getPurchasableOffer('premium_monthly'), MONTHLY_PASS);
  assert.equal(MONTHLY_PASS.amountPaise, 9900);
  assert.equal(MONTHLY_PASS.currency, 'INR');
  assert.equal(MONTHLY_PASS.durationDays, 30);
  assert.equal(formatOfferPrice(MONTHLY_PASS.amountPaise), '₹99');
  assert.equal(formatOfferPrice(9950), '₹99.50');
});
test('reject annual and unexpected offers, including inherited keys', () => {
  for (const input of ['premium_annual', '__proto__', 'constructor', '', 99, null, undefined, {}]) {
    assert.equal(getPurchasableOffer(input), null);
  }
});
const valid = { mode: 'test', keyId: 'rzp_test_fixture', keySecret: 'fixture', webhookSecret: 'fixture',
  databaseUrl: 'https://staging.example.invalid', stagingDatabaseUrl: 'https://staging.example.invalid' };
test('sandbox requires explicit test mode, test key and matching staging endpoint', () => {
  assert.equal(isTestCheckoutEnabled(valid), true);
  for (const override of [{ mode: 'live' }, { mode: undefined }, { keyId: 'rzp_live_fixture' },
    { keyId: undefined }, { keySecret: undefined }, { webhookSecret: undefined },
    { stagingDatabaseUrl: undefined }, { databaseUrl: 'https://other.example.invalid' }]) {
    assert.equal(isTestCheckoutEnabled({ ...valid, ...override }), false);
  }
  assert.equal(isTestCheckoutEnabled({}), false);
});

test('order receipt is opaque and within provider length limit', () => {
  const first = makeOrderReceipt(randomUUID());
  const second = makeOrderReceipt(randomUUID());
  assert.equal(first.length, 39);
  assert.notEqual(first, second);
});

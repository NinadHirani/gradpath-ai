import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_LIMITS, SANDBOX_LIMITS, expectedLimit, isCreditType, isEntitlement, isQuotaDecision } from '../lib/quota-policy.ts';
const base = { tier: 'free', status: 'active', quotaPlan: 'free', allowed: true, used: 1, limit: 5, remaining: 4,
  resetAt: new Date(Date.now()+3600000).toISOString() };
test('feature whitelist and exact free/sandbox budgets', () => {
  assert.deepEqual(Object.values(DAILY_LIMITS), [5,2,1,1,3]);
  assert.deepEqual(Object.values(SANDBOX_LIMITS), [30,20,10,5,10]);
  for (const k of Object.keys(DAILY_LIMITS)) { assert.equal(isCreditType(k),true); assert.equal(expectedLimit('sandbox',k),SANDBOX_LIMITS[k]); }
  assert.equal(isCreditType('__proto__'),false);
  assert.equal(expectedLimit('legacy','chat_messages'),null);
  assert.equal(expectedLimit('legacy','study_plans_generated'),1);
});
test('reject inconsistent or expired paid entitlements', () => {
  assert.equal(isEntitlement({ tier: ['free'], status:'active', quotaPlan:'free' }),false);
  assert.equal(isEntitlement({ tier:'pro', status:'active', quotaPlan:'sandbox', expiresAt:'2000-01-01', billingCycle:'monthly' }),false);
  assert.equal(isEntitlement({ tier:'pro', status:'active', quotaPlan:'sandbox', expiresAt:new Date(Date.now()+86400000).toISOString(), billingCycle:'monthly' }),true);
});
test('reservation and read allowed flags differ at the cap', () => {
  assert.equal(isQuotaDecision(base,'chat_messages',true),true);
  assert.equal(isQuotaDecision({...base,used:5,remaining:0},'chat_messages',true),true);
  assert.equal(isQuotaDecision({...base,used:5,remaining:0},'chat_messages',false),false);
  assert.equal(isQuotaDecision({...base,used:5,remaining:0,allowed:false},'chat_messages',false),true);
  assert.equal(isQuotaDecision({...base,limit:500,remaining:499},'chat_messages',true),false);
  assert.equal(isQuotaDecision({...base,remaining:-1},'chat_messages',true),false);
  assert.equal(isQuotaDecision({...base,used:0,remaining:5},'chat_messages',true),false);
});

import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabase';
import { isCreditType, isQuotaDecision, isEntitlement, QUOTA_UNAVAILABLE,
  type CreditType, type Entitlement, type QuotaDecision } from './quota-policy';

export type QuotaResult = { ok: true; decision: QuotaDecision } | { ok: false };
export async function readEntitlement(userId: string): Promise<Entitlement | null> {
  if (!supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin.rpc('gradpath_read_entitlement', { p_user_id: userId });
    return !error && isEntitlement(data) ? data : null;
  } catch { return null; }
}
/** Only server handlers invoke this after identity and input validation. Fail closed on DB errors. */
export async function featureQuota(userId: string, feature: CreditType, reserve: boolean): Promise<QuotaResult> {
  if (!supabaseAdmin || !isCreditType(feature)) return { ok: false };
  try {
    const { data, error } = await supabaseAdmin.rpc('gradpath_feature_quota', {
      p_user_id: userId, p_feature: feature, p_reserve: reserve,
    });
    return !error && isQuotaDecision(data, feature, reserve) ? { ok: true, decision: data } : { ok: false };
  } catch { return { ok: false }; }
}
export async function reserveFeatureAttempt(userId: string, feature: CreditType): Promise<NextResponse | null> {
  const result = await featureQuota(userId, feature, true);
  if (!result.ok) return NextResponse.json({ error: QUOTA_UNAVAILABLE, code: 'QUOTA_UNAVAILABLE' }, { status: 503 });
  if (!result.decision.allowed) return NextResponse.json({
    error: 'Daily attempt limit reached. Try again after the reset.',
    code: 'CREDIT_EXHAUSTED', tier: result.decision.tier, resetAt: result.decision.resetAt,
  }, { status: 402 });
  return null;
}

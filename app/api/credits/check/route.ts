import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { featureQuota } from '@/lib/feature-quota';
import { isCreditType, QUOTA_UNAVAILABLE } from '@/lib/quota-policy';
export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  if (!isCreditType(body?.featureType)) return NextResponse.json({ error: 'Invalid featureType' }, { status: 400 });
  const result = await featureQuota(auth.userId, body.featureType, false);
  if (!result.ok) return NextResponse.json({ allowed: false, reason: QUOTA_UNAVAILABLE }, { status: 503 });
  return NextResponse.json({ ...result.decision, reason: result.decision.allowed ? undefined : 'Daily attempt limit reached' },
    { status: result.decision.allowed ? 200 : 402 });
}

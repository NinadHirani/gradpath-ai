import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { deductCredit, refundCredit, CreditType } from '@/lib/credits-system';

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const { featureType, action } = await req.json();

    if (!featureType || !['chat_messages', 'documents_uploaded', 'roadmaps_generated'].includes(featureType)) {
      return NextResponse.json(
        { error: 'Invalid featureType' },
        { status: 400 }
      );
    }

    if (!action || !['deduct', 'refund'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be one of: deduct, refund' },
        { status: 400 }
      );
    }

    let success = false;

    if (action === 'deduct') {
      success = await deductCredit(auth.userId, featureType as CreditType);
    } else if (action === 'refund') {
      success = await refundCredit(auth.userId, featureType as CreditType);
    }

    return NextResponse.json({ success, action, featureType });
  } catch (error) {
    console.error('[/api/credits/use] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

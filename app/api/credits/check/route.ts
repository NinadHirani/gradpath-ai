import { NextRequest, NextResponse } from 'next/server';
import { getUserCookie } from '@/lib/request-auth';
import { canUseFeature } from '@/lib/subscription-system';

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserCookie();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { featureType } = await req.json();

    if (!featureType || !['chat_messages', 'documents_uploaded', 'roadmaps_generated'].includes(featureType)) {
      return NextResponse.json(
        { error: 'Invalid featureType. Must be one of: chat_messages, documents_uploaded, roadmaps_generated' },
        { status: 400 }
      );
    }

    const result = await canUseFeature(userId, featureType);

    if (!result.allowed) {
      return NextResponse.json(
        {
          allowed: false,
          reason: result.reason,
          tier: result.tier,
        },
        { status: 402 }
      );
    }

    return NextResponse.json({
      allowed: true,
      tier: result.tier,
    });
  } catch (error) {
    console.error('[/api/credits/check] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

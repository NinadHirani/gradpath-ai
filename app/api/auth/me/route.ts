import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { getUserSubscription } from '@/lib/subscription-system';
import { featureQuota } from '@/lib/feature-quota';
import type { QuotaDecision } from '@/lib/quota-policy';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';


/**
 * GET /api/auth/me
 * Returns the current user's profile, subscription tier, and credit usage.
 * Used by client components for universal auth state.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) {
      return NextResponse.json(
        { authenticated: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const userId = auth.userId;

    const subscription = await getUserSubscription(userId);
    const [chat, documents, roadmaps] = await Promise.all([
      featureQuota(userId, 'chat_messages', false), featureQuota(userId, 'documents_uploaded', false),
      featureQuota(userId, 'roadmaps_generated', false),
    ]);
    const usage = (d: QuotaDecision) => ({ used: d.used, limit: d.limit, remaining: d.remaining });
    const credits = chat.ok && documents.ok && roadmaps.ok && [chat.decision, documents.decision, roadmaps.decision].every(d => d.quotaPlan === subscription.quotaPlan && d.limit !== null)
      ? { chat: usage(chat.decision), documents: usage(documents.decision), roadmaps: usage(roadmaps.decision) } : null;

    // Check if user is anonymous
    let isAnonymous = false;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseAnonKey && !supabaseUrl.startsWith('[') && supabaseUrl.startsWith('http')) {
      try {
        const cookieStore = await cookies();
        const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
          cookies: {
            getAll() { return cookieStore.getAll(); },
            setAll(cookiesToSet) {
              try {
                cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
              } catch {}
            },
          },
        });
        const { data: { user } } = await supabase.auth.getUser();
        isAnonymous = user?.is_anonymous ?? false;
      } catch (e) {
        console.warn('[/api/auth/me] Error fetching supabase user:', e);
      }
    }

    return NextResponse.json({
      authenticated: true,
      userId,
      tier: isAnonymous ? 'free' : subscription.tier,
      subscriptionStatus: subscription.status,
      credits,
      isUnlimited: !isAnonymous && subscription.quotaPlan === 'legacy',
      isAnonymous
    });
  } catch (error) {
    console.error('[/api/auth/me] Error:', error);
    return NextResponse.json(
      { authenticated: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

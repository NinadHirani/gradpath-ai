import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { getUserSubscription } from '@/lib/subscription-system';
import { getUserCredits, DAILY_LIMITS } from '@/lib/credits-system';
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

    // Fetch subscription status
    let subscription: { tier: string; status: string } = { tier: 'free', status: 'active' };
    try {
      subscription = await getUserSubscription(userId);
    } catch (e) {
      console.warn('[/api/auth/me] Failed to fetch subscription:', e);
    }

    // Fetch credits
    let credits = null;
    try {
      const rawCredits = await getUserCredits(userId);
      if (rawCredits) {
        credits = {
          chat: {
            used: rawCredits.chat_messages_used,
            limit: DAILY_LIMITS.chat_messages,
            remaining: Math.max(0, DAILY_LIMITS.chat_messages - rawCredits.chat_messages_used),
          },
          documents: {
            used: rawCredits.documents_uploaded,
            limit: DAILY_LIMITS.documents_uploaded,
            remaining: Math.max(0, DAILY_LIMITS.documents_uploaded - rawCredits.documents_uploaded),
          },
          roadmaps: {
            used: rawCredits.roadmaps_generated,
            limit: DAILY_LIMITS.roadmaps_generated,
            remaining: Math.max(0, DAILY_LIMITS.roadmaps_generated - rawCredits.roadmaps_generated),
          },
        };
      }
    } catch (e) {
      console.warn('[/api/auth/me] Failed to fetch credits:', e);
    }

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
      isUnlimited: !isAnonymous && subscription.tier !== 'free',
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

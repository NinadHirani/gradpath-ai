import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getUserSubscription } from '@/lib/subscription-system';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Missing required fields: email, password' },
        { status: 400 }
      );
    }

    // Authenticate user
    const { data: authData, error: authError } = await supabaseAdmin!.auth.admin.signInWithPassword(
      email,
      password
    );

    if (authError || !authData.user) {
      console.error('[/api/auth/login] Auth error:', authError);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const userId = authData.user.id;

    // Fetch profile
    const { data: profile, error: profileError } = await supabaseAdmin!
      .from('profiles')
      .select('role, subscription_tier, email')
      .eq('user_id', userId)
      .single();

    if (profileError || !profile) {
      console.error('[/api/auth/login] Profile fetch error:', profileError);
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 500 }
      );
    }

    // Get current subscription status
    const subscription = await getUserSubscription(userId);

    // Build response with cookies
    const response = NextResponse.json(
      {
        user_id: userId,
        email: profile.email,
        role: profile.role,
        subscription_tier: subscription.tier,
        access_token: authData.session?.access_token,
      },
      { status: 200 }
    );

    // Set session cookies
    if (authData.session) {
      response.cookies.set('sb-access-token', authData.session.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
      });

      if (authData.session.refresh_token) {
        response.cookies.set('sb-refresh-token', authData.session.refresh_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 365,
        });
      }
    }

    return response;
  } catch (error) {
    console.error('[/api/auth/login] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

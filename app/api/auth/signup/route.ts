import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { email, password, role } = await req.json();

    // Validate inputs
    if (!email || !password || !role) {
      return NextResponse.json(
        { error: 'Missing required fields: email, password, role' },
        { status: 400 }
      );
    }

    if (!['student', 'teacher', 'recruiter'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be one of: student, teacher, recruiter' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Create auth user
    const { data: authData, error: authError } = await supabaseAdmin!.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError) {
      console.error('[/api/auth/signup] Auth creation error:', authError);
      return NextResponse.json(
        { error: authError.message || 'Failed to create user' },
        { status: 400 }
      );
    }

    const userId = authData.user.id;

    // Create profile
    const { error: profileError } = await supabaseAdmin!
      .from('profiles')
      .insert({
        user_id: userId,
        email,
        role,
        subscription_tier: 'free',
      });

    if (profileError) {
      console.error('[/api/auth/signup] Profile creation error:', profileError);
      // Rollback auth user
      await supabaseAdmin!.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: 'Failed to create user profile' },
        { status: 500 }
      );
    }

    // Create daily credits (for students and teachers)
    if (role === 'student' || role === 'teacher') {
      const today = new Date().toISOString().split('T')[0];
      const { error: creditsError } = await supabaseAdmin!
        .from('user_credits')
        .insert({
          user_id: userId,
          date: today,
          chat_messages_used: 0,
          documents_uploaded: 0,
          roadmaps_generated: 0,
        });

      if (creditsError) {
        console.error('[/api/auth/signup] Credits creation error:', creditsError);
        // Continue anyway - credits can be created on first use
      }
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: 'Supabase auth is not configured' },
        { status: 500 }
      );
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: sessionData, error: sessionError } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (sessionError) {
      console.error('[/api/auth/signup] Session creation error:', sessionError);
      return NextResponse.json(
        { error: 'Failed to create session' },
        { status: 500 }
      );
    }

    // Build response with cookies
    const response = NextResponse.json(
      {
        user_id: userId,
        email,
        role,
        subscription_tier: 'free',
        access_token: sessionData.session?.access_token,
      },
      { status: 201 }
    );

    // Set session cookies
    if (sessionData.session) {
      response.cookies.set('sb-access-token', sessionData.session.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365, // 1 year
      });

      response.cookies.set('sb-refresh-token', sessionData.session.refresh_token || '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
      });
    }

    return response;
  } catch (error) {
    console.error('[/api/auth/signup] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

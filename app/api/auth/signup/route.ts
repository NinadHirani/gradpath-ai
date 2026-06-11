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

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: 'Supabase is not configured' }, { status: 500 });
    }

    // Use anon client for standard signup (enforces email verification if enabled)
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role },
        emailRedirectTo: `${new URL(req.url).origin}/auth/callback`,
      },
    });

    if (authError || !authData.user) {
      console.error('[/api/auth/signup] Auth error:', authError);
      return NextResponse.json(
        { error: authError?.message || 'Failed to create account' },
        { status: 400 }
      );
    }

    const userId = authData.user.id;

    // Create user profile entry using admin client
    const { error: profileError } = await supabaseAdmin!
      .from('user_profiles')
      .upsert({
        user_id: userId,
        email,
        role,
        onboarding_complete: false,
      });

    if (profileError) {
      console.error('[/api/auth/signup] Profile creation error:', profileError);
    }

    return NextResponse.json({
      success: true,
      message: 'Check your email for a confirmation link.',
      userId,
    }, { status: 201 });

  } catch (error) {
    console.error('[/api/auth/signup] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

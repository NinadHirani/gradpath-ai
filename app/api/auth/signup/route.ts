import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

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
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: 'Supabase is not configured' }, { status: 500 });
    }

    // Determine the correct origin for redirect URL
    // On Vercel, use NEXT_PUBLIC_SITE_URL or VERCEL_URL; locally fall back to req.url
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
      new URL(req.url).origin;

    // Use anon client for standard signup (enforces email verification if enabled)
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role },
        emailRedirectTo: `${siteUrl}/auth/callback`,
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

    // Create user profile entry using admin client (if service role key is available)
    if (serviceRoleKey) {
      const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });

      const { error: profileError } = await supabaseAdmin
        .from('user_profiles')
        .upsert({
          user_id: userId,
          email,
          role,
          onboarding_complete: false,
          preferences: {
            email,
            role,
            onboarding_complete: false,
          },
        }, { onConflict: 'user_id' });

      if (profileError) {
        console.error('[/api/auth/signup] Profile creation error:', profileError);
        // Don't fail signup — profile will be created on first login if needed
      }
    } else {
      console.warn('[/api/auth/signup] SUPABASE_SERVICE_ROLE_KEY not set — skipping profile creation');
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

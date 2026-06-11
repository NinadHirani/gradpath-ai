import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/teacher/students — List students visible to the teacher
 * POST /api/teacher/students — Enroll a new student by email
 */

export async function GET(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    // Verify teacher role
    const { data: profile } = await supabaseAdmin!
      .from('user_profiles')
      .select('role')
      .eq('user_id', auth.userId)
      .single();

    if (!profile || !['teacher', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Unauthorized — teacher role required' }, { status: 403 });
    }

    // Fetch student profiles (students who have profiles)
    const { data: students, error } = await supabaseAdmin!
      .from('user_profiles')
      .select('user_id, email, created_at')
      .eq('role', 'student')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('[Teacher/Students] Fetch error:', error);
      return NextResponse.json({ error: 'Failed to fetch students' }, { status: 500 });
    }

    return NextResponse.json({ students: students || [] });
  } catch (error) {
    console.error('[Teacher/Students] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    // Verify teacher role
    const { data: profile } = await supabaseAdmin!
      .from('user_profiles')
      .select('role')
      .eq('user_id', auth.userId)
      .single();

    if (!profile || !['teacher', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Unauthorized — teacher role required' }, { status: 403 });
    }

    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ error: 'Student email is required' }, { status: 400 });
    }

    // Check if student exists
    const { data: studentProfile, error: findError } = await supabaseAdmin!
      .from('user_profiles')
      .select('user_id, email, role')
      .eq('email', email)
      .single();

    if (findError || !studentProfile) {
      return NextResponse.json({ error: 'No student found with that email' }, { status: 404 });
    }

    if (studentProfile.role !== 'student') {
      return NextResponse.json({ error: 'That user is not registered as a student' }, { status: 400 });
    }

    return NextResponse.json({ success: true, student: studentProfile });
  } catch (error) {
    console.error('[Teacher/Students] POST Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
